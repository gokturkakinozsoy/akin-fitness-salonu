import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getApp } from 'firebase/app';
import { db } from '../firebase';
import type {
  PushNotificationPreferences,
  PushSubscriptionChannelMode,
} from '../types/fitness';

export type BrowserPushPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export interface StandardWebPushSubscriptionData {
  endpoint: string;
  p256dh: string;
  auth: string;
  platform: string;
}

const PUSH_SW_URL = '/firebase-messaging-sw.js';
const PUSH_SW_SCOPE = '/firebase-cloud-messaging-push-scope';
const DEVICE_ID_STORAGE_KEY = 'akin_push_device_id';

export const DEFAULT_PUSH_PREFERENCES: PushNotificationPreferences = {
  enabled: false,
  approvedAppointments: true,
  upcomingClasses: true,
  minutesBefore: 60,
};

export function getBrowserNotificationPermission(): BrowserPushPermission {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export function isPushNotificationApiSupported(): boolean {
  return typeof window !== 'undefined' && typeof Notification !== 'undefined';
}

export function isStandardWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    typeof Notification !== 'undefined'
  );
}

export function detectPushPlatform(endpoint?: string | null): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isAppleEndpoint = Boolean(endpoint && endpoint.includes('.push.apple.com'));
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isMacSafari =
    /Macintosh/i.test(ua) && /Safari/i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua);

  if (isAppleEndpoint || isIos) {
    return isIos ? 'ios-safari-apns' : 'macos-safari-apns';
  }
  if (isMacSafari) {
    return 'macos-safari-apns';
  }
  if (/Android/i.test(ua)) {
    return 'android-webpush';
  }
  return 'web-push';
}

export function getPushPrefsStorageKey(uid: string): string {
  return `akin_push_prefs_${uid}`;
}

export function readStoredPushPreferences(uid: string): PushNotificationPreferences {
  if (!uid || typeof window === 'undefined') {
    return { ...DEFAULT_PUSH_PREFERENCES };
  }
  try {
    const raw = window.localStorage.getItem(getPushPrefsStorageKey(uid));
    if (!raw) return { ...DEFAULT_PUSH_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<PushNotificationPreferences>;
    return {
      enabled: Boolean(parsed.enabled),
      approvedAppointments:
        parsed.approvedAppointments !== undefined ? Boolean(parsed.approvedAppointments) : true,
      upcomingClasses:
        parsed.upcomingClasses !== undefined ? Boolean(parsed.upcomingClasses) : true,
      minutesBefore: Math.min(120, Math.max(15, Number(parsed.minutesBefore) || 60)),
    };
  } catch {
    return { ...DEFAULT_PUSH_PREFERENCES };
  }
}

export function writeStoredPushPreferences(
  uid: string,
  prefs: PushNotificationPreferences
): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getPushPrefsStorageKey(uid), JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function getOrCreatePushDeviceId(): string {
  if (typeof window === 'undefined') return 'dev_ssr_fallback';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_\-]{8,64}$/.test(existing)) {
      return existing;
    }
    const nextId = `dev_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function hasConfiguredFcmVapidKey(): boolean {
  return Boolean(import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim());
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function waitForServiceWorkerActive(
  reg: ServiceWorkerRegistration
): Promise<ServiceWorkerRegistration> {
  if (reg.active) return reg;
  const worker = reg.installing || reg.waiting;
  if (!worker) return reg;

  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, 4000);
    const onStateChange = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        window.clearTimeout(timer);
        worker.removeEventListener('statechange', onStateChange);
        resolve();
      }
    };
    worker.addEventListener('statechange', onStateChange);
  });
  return reg;
}

export async function getOrRegisterPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration(PUSH_SW_SCOPE);
    if (existing) {
      return await waitForServiceWorkerActive(existing);
    }
    const reg = await navigator.serviceWorker.register(PUSH_SW_URL, {
      scope: PUSH_SW_SCOPE,
    });
    return await waitForServiceWorkerActive(reg);
  } catch {
    return null;
  }
}

function extractSubscriptionKeys(
  subscription: PushSubscription
): StandardWebPushSubscriptionData | null {
  const json = subscription.toJSON();
  const endpoint = json.endpoint?.trim() || subscription.endpoint?.trim() || '';
  const p256dh = json.keys?.p256dh?.trim() || '';
  const auth = json.keys?.auth?.trim() || '';

  if (!endpoint.startsWith('https://') || !p256dh || !auth) {
    return null;
  }

  return {
    endpoint,
    p256dh,
    auth,
    platform: detectPushPlatform(endpoint),
  };
}

export async function subscribeStandardWebPush(
  vapidPublicKey: string
): Promise<StandardWebPushSubscriptionData | null> {
  const cleanKey = vapidPublicKey.trim();
  if (!cleanKey || !isStandardWebPushSupported()) {
    return null;
  }

  try {
    const swReg = await getOrRegisterPushServiceWorker();
    if (!swReg || !swReg.pushManager) {
      return null;
    }

    const existing = await swReg.pushManager.getSubscription();
    if (existing) {
      const extracted = extractSubscriptionKeys(existing);
      if (extracted) {
        return extracted;
      }
    }

    const created = await swReg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(cleanKey),
    });
    return extractSubscriptionKeys(created);
  } catch {
    return null;
  }
}

export async function unsubscribeStandardWebPush(): Promise<void> {
  if (!isStandardWebPushSupported()) return;
  try {
    const existingReg = await navigator.serviceWorker.getRegistration(PUSH_SW_SCOPE);
    if (!existingReg || !existingReg.pushManager) return;
    const sub = await existingReg.pushManager.getSubscription();
    if (sub) {
      await sub.unsubscribe();
    }
  } catch {
    // Non-fatal cleanup
  }
}

export async function obtainFcmTokenIfConfigured(): Promise<{
  token: string | null;
  vapidConfigured: boolean;
}> {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();
  if (!vapidKey) {
    return { token: null, vapidConfigured: false };
  }

  try {
    const messagingMod = await import('firebase/messaging');
    const supported = await messagingMod.isSupported();
    if (!supported) {
      return { token: null, vapidConfigured: true };
    }
    const swReg = await getOrRegisterPushServiceWorker();
    const messaging = messagingMod.getMessaging(getApp());
    const token = await messagingMod.getToken(messaging, {
      vapidKey,
      ...(swReg ? { serviceWorkerRegistration: swReg } : {}),
    });
    return {
      token: token || null,
      vapidConfigured: true,
    };
  } catch {
    return { token: null, vapidConfigured: true };
  }
}

export async function subscribeForegroundFcmMessages(
  onMessageReceived: (payload: {
    title: string;
    body: string;
    url?: string;
    tag?: string;
  }) => void
): Promise<() => void> {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();
  if (!vapidKey || typeof window === 'undefined') {
    return () => {};
  }

  let cancelled = false;
  let unsubscribe: (() => void) | null = null;

  try {
    const messagingMod = await import('firebase/messaging');
    const supported = await messagingMod.isSupported();
    if (!supported || cancelled) return () => {};
    const messaging = messagingMod.getMessaging(getApp());
    unsubscribe = messagingMod.onMessage(messaging, (payload) => {
      const title =
        payload.notification?.title || payload.data?.title || 'Akın Fitness Salonu';
      const body = payload.notification?.body || payload.data?.body || '';
      onMessageReceived({
        title,
        body,
        url: payload.data?.url,
        tag: payload.data?.tag,
      });
    });
  } catch {
    return () => {};
  }

  return () => {
    cancelled = true;
    if (unsubscribe) unsubscribe();
  };
}

export async function showLocalPushNotification(params: {
  title: string;
  body: string;
  tag?: string;
  url?: string;
}): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const safeUrl =
    params.url && params.url.startsWith('/') && !params.url.startsWith('//')
      ? params.url
      : '/ders-programi';

  const options: NotificationOptions = {
    body: params.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: params.tag || 'akin-fitness-reminder',
    data: { url: safeUrl },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration(PUSH_SW_SCOPE);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(params.title, options);
        return true;
      }
    }
  } catch {
    // Service worker fallback to Window Notification
  }

  try {
    const instance = new Notification(params.title, options);
    instance.onclick = () => {
      try {
        window.focus();
        if (window.location.pathname !== safeUrl) {
          window.location.assign(safeUrl);
        }
      } catch {
        // Ignore window focus errors
      }
      instance.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function savePushSubscriptionToFirestore(params: {
  userId: string;
  deviceId: string;
  channelMode: PushSubscriptionChannelMode;
  fcmToken?: string | null;
  webPush?: StandardWebPushSubscriptionData | null;
  apnsToken?: string | null;
  preferences: PushNotificationPreferences;
}): Promise<void> {
  const payload: Record<string, unknown> = {
    userId: params.userId,
    deviceId: params.deviceId,
    channelMode: params.channelMode,
    enabled: params.preferences.enabled,
    approvedAppointments: params.preferences.approvedAppointments,
    upcomingClasses: params.preferences.upcomingClasses,
    minutesBefore: Math.min(
      120,
      Math.max(15, Math.round(params.preferences.minutesBefore || 60))
    ),
    userAgent:
      typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : 'browser',
    updatedAt: serverTimestamp(),
  };

  if (params.fcmToken && params.fcmToken.trim().length >= 10) {
    payload.fcmToken = params.fcmToken.trim().slice(0, 512);
  }
  if (params.webPush?.endpoint && params.webPush.p256dh && params.webPush.auth) {
    payload.endpoint = params.webPush.endpoint.slice(0, 1024);
    payload.p256dh = params.webPush.p256dh.slice(0, 256);
    payload.auth = params.webPush.auth.slice(0, 128);
    payload.platform = params.webPush.platform.slice(0, 32);
  } else {
    payload.platform = detectPushPlatform(null).slice(0, 32);
  }
  if (params.apnsToken && params.apnsToken.trim().length >= 16) {
    payload.apnsToken = params.apnsToken.trim().slice(0, 256);
  }

  try {
    await setDoc(
      doc(db, 'users', params.userId, 'pushSubscriptions', params.deviceId),
      payload
    );
  } catch {
    // Firestore failure should not block browser notification delivery
  }
}

export async function removePushSubscriptionFromFirestore(
  userId: string,
  deviceId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', userId, 'pushSubscriptions', deviceId));
  } catch {
    // Non-fatal cleanup
  }
}
