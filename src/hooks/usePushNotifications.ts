import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type {
  PushNotificationPreferences,
  PushSubscriptionChannelMode,
} from '../types/fitness';
import {
  type BrowserPushPermission,
  type StandardWebPushSubscriptionData,
  DEFAULT_PUSH_PREFERENCES,
  detectPushPlatform,
  getBrowserNotificationPermission,
  getOrCreatePushDeviceId,
  hasConfiguredFcmVapidKey,
  isPushNotificationApiSupported,
  obtainFcmTokenIfConfigured,
  readStoredPushPreferences,
  removePushSubscriptionFromFirestore,
  savePushSubscriptionToFirestore,
  showLocalPushNotification,
  subscribeForegroundFcmMessages,
  subscribeStandardWebPush,
  unsubscribeStandardWebPush,
  writeStoredPushPreferences,
} from '../utils/webPushNotifications';
import {
  type ServerPushConfigResponse,
  type ServerPushDispatchChannels,
  dispatchServerPushNotification,
  fetchServerPushConfig,
} from '../services/pushNotificationApi';
import { notifyToast } from '../utils/toast';

export interface EnablePushResult {
  ok: boolean;
  permission: BrowserPushPermission;
  fcmToken: string | null;
  channelMode: PushSubscriptionChannelMode;
  webPushEndpoint: string | null;
}

export interface SendTestPushResult {
  ok: boolean;
  mode: 'server' | 'local' | 'failed';
  sentCount?: number;
  channels?: ServerPushDispatchChannels;
  reason?: string;
}

const INITIAL_SERVER_CONFIG: ServerPushConfigResponse = {
  ok: false,
  vapidPublicKey: null,
  webPushConfigured: false,
  fcmConfigured: false,
  apnsConfigured: false,
  anyServerChannelConfigured: false,
};

function resolveChannelMode(
  webPush: StandardWebPushSubscriptionData | null,
  fcmToken: string | null
): PushSubscriptionChannelMode {
  if (webPush?.endpoint) {
    return webPush.platform.includes('apns') ? 'apns' : 'webpush';
  }
  if (fcmToken) {
    return 'fcm';
  }
  return 'browser';
}

export function usePushNotifications(currentUser: User | null) {
  const uid = currentUser?.uid ?? '';
  const [permission, setPermission] = useState<BrowserPushPermission>(() =>
    getBrowserNotificationPermission()
  );
  const [preferences, setPreferences] = useState<PushNotificationPreferences>(() =>
    uid ? readStoredPushPreferences(uid) : { ...DEFAULT_PUSH_PREFERENCES }
  );
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [webPushSub, setWebPushSub] =
    useState<StandardWebPushSubscriptionData | null>(null);
  const [serverConfig, setServerConfig] =
    useState<ServerPushConfigResponse>(INITIAL_SERVER_CONFIG);
  const [subscribing, setSubscribing] = useState(false);
  const [testingServerPush, setTestingServerPush] = useState(false);
  const [syncRevision, setSyncRevision] = useState(0);

  const serverConfigRef = useRef<ServerPushConfigResponse>(INITIAL_SERVER_CONFIG);

  const isSupported = isPushNotificationApiSupported();
  const hasFcmVapidKey = hasConfiguredFcmVapidKey();
  const hasVapidKey = Boolean(serverConfig.vapidPublicKey || hasFcmVapidKey);
  const activeChannelMode = resolveChannelMode(webPushSub, fcmToken);
  const pushPlatform = webPushSub?.platform || detectPushPlatform(null);

  // Sunucu push yapılandırmasını (public VAPID anahtarı ve aktif sunucu kanalları) yükle
  useEffect(() => {
    let active = true;
    void fetchServerPushConfig().then((cfg) => {
      if (!active) return;
      serverConfigRef.current = cfg;
      setServerConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  // Service Worker pushsubscriptionchange rotasyon mesajını dinle
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'PUSH_SUBSCRIPTION_CHANGED') {
        setSyncRevision((prev) => prev + 1);
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, []);

  useEffect(() => {
    setPermission(getBrowserNotificationPermission());
    if (!uid) {
      setPreferences({ ...DEFAULT_PUSH_PREFERENCES });
      setFcmToken(null);
      setWebPushSub(null);
      return;
    }
    setPreferences(readStoredPushPreferences(uid));
  }, [uid]);

  const isPushActive =
    Boolean(currentUser) && preferences.enabled && permission === 'granted';

  // Etkinse gerçek Web Push (VAPID/APNs) + FCM aboneliklerini yenile ve Firestore ile eşitle
  useEffect(() => {
    if (!currentUser || !isPushActive) return;

    let active = true;
    let unsubForeground = () => {};

    const syncDevice = async () => {
      const cfg = serverConfigRef.current.ok
        ? serverConfigRef.current
        : await fetchServerPushConfig();
      if (!active) return;
      if (cfg.ok) {
        serverConfigRef.current = cfg;
        setServerConfig(cfg);
      }

      const deviceId = getOrCreatePushDeviceId();
      const [nextWebPush, fcmRes] = await Promise.all([
        cfg.vapidPublicKey
          ? subscribeStandardWebPush(cfg.vapidPublicKey)
          : Promise.resolve(null),
        obtainFcmTokenIfConfigured(),
      ]);

      if (!active) return;
      setWebPushSub(nextWebPush);
      if (fcmRes.token) setFcmToken(fcmRes.token);

      const channelMode = resolveChannelMode(nextWebPush, fcmRes.token);

      await savePushSubscriptionToFirestore({
        userId: currentUser.uid,
        deviceId,
        channelMode,
        fcmToken: fcmRes.token,
        webPush: nextWebPush,
        preferences,
      });

      unsubForeground = await subscribeForegroundFcmMessages(async (msg) => {
        await showLocalPushNotification({
          title: msg.title,
          body: msg.body,
          tag: msg.tag || 'akin-fcm-foreground',
          url: msg.url || '/profil',
        });
        if (msg.body) {
          notifyToast.info(`${msg.title} — ${msg.body}`);
        }
      });
    };

    void syncDevice();

    return () => {
      active = false;
      unsubForeground();
    };
  }, [currentUser, isPushActive, preferences, syncRevision]);

  const enablePushNotifications = useCallback(async (): Promise<EnablePushResult> => {
    const currentPerm = getBrowserNotificationPermission();
    setPermission(currentPerm);

    if (currentPerm === 'unsupported' || typeof Notification === 'undefined') {
      return {
        ok: false,
        permission: 'unsupported',
        fcmToken: null,
        channelMode: 'browser',
        webPushEndpoint: null,
      };
    }

    setSubscribing(true);
    try {
      let resolvedPerm: NotificationPermission = Notification.permission;
      if (resolvedPerm === 'default') {
        resolvedPerm = await Notification.requestPermission();
      }
      setPermission(resolvedPerm);

      if (resolvedPerm !== 'granted') {
        return {
          ok: false,
          permission: resolvedPerm,
          fcmToken: null,
          channelMode: 'browser',
          webPushEndpoint: null,
        };
      }

      const nextPrefs: PushNotificationPreferences = {
        ...preferences,
        enabled: true,
      };
      setPreferences(nextPrefs);
      if (uid) {
        writeStoredPushPreferences(uid, nextPrefs);
      }

      const cfg = await fetchServerPushConfig(true);
      serverConfigRef.current = cfg;
      setServerConfig(cfg);

      const [nextWebPush, fcmRes] = await Promise.all([
        cfg.vapidPublicKey
          ? subscribeStandardWebPush(cfg.vapidPublicKey)
          : Promise.resolve(null),
        obtainFcmTokenIfConfigured(),
      ]);

      setWebPushSub(nextWebPush);
      setFcmToken(fcmRes.token);

      const channelMode = resolveChannelMode(nextWebPush, fcmRes.token);

      if (currentUser) {
        const deviceId = getOrCreatePushDeviceId();
        await savePushSubscriptionToFirestore({
          userId: currentUser.uid,
          deviceId,
          channelMode,
          fcmToken: fcmRes.token,
          webPush: nextWebPush,
          preferences: nextPrefs,
        });
      }

      return {
        ok: true,
        permission: 'granted',
        fcmToken: fcmRes.token,
        channelMode,
        webPushEndpoint: nextWebPush?.endpoint ?? null,
      };
    } finally {
      setSubscribing(false);
    }
  }, [currentUser, preferences, uid]);

  const disablePushNotifications = useCallback(async (): Promise<void> => {
    const nextPrefs: PushNotificationPreferences = {
      ...preferences,
      enabled: false,
    };
    setPreferences(nextPrefs);
    setFcmToken(null);
    setWebPushSub(null);
    await unsubscribeStandardWebPush();
    if (uid) {
      writeStoredPushPreferences(uid, nextPrefs);
      const deviceId = getOrCreatePushDeviceId();
      await removePushSubscriptionFromFirestore(uid, deviceId);
    }
  }, [preferences, uid]);

  const updatePreferences = useCallback(
    async (patch: Partial<PushNotificationPreferences>): Promise<void> => {
      const nextPrefs: PushNotificationPreferences = {
        ...preferences,
        ...patch,
      };
      setPreferences(nextPrefs);
      if (uid) {
        writeStoredPushPreferences(uid, nextPrefs);
        if (nextPrefs.enabled && getBrowserNotificationPermission() === 'granted') {
          const deviceId = getOrCreatePushDeviceId();
          await savePushSubscriptionToFirestore({
            userId: uid,
            deviceId,
            channelMode: resolveChannelMode(webPushSub, fcmToken),
            fcmToken,
            webPush: webPushSub,
            preferences: nextPrefs,
          });
        }
      }
    },
    [fcmToken, preferences, uid, webPushSub]
  );

  const sendTestNotification = useCallback(
    async (title: string, body: string): Promise<SendTestPushResult> => {
      setTestingServerPush(true);
      try {
        if (currentUser) {
          const serverRes = await dispatchServerPushNotification({
            recipientUserId: currentUser.uid,
            title,
            body,
            url: '/ders-programi',
            tag: 'akin-test-push',
          });

          if (serverRes?.push?.sent) {
            return {
              ok: true,
              mode: 'server',
              sentCount: serverRes.push.sentCount ?? 1,
              channels: serverRes.push.channels,
            };
          }

          // Sunucu kanalları henüz ortam değişkeni ile tanımlanmadıysa yerel tarayıcı testine düş
          const localOk = await showLocalPushNotification({
            title,
            body,
            tag: 'akin-test-push',
            url: '/ders-programi',
          });
          return {
            ok: localOk,
            mode: localOk ? 'local' : 'failed',
            reason: serverRes?.push?.reason,
          };
        }

        const localOk = await showLocalPushNotification({
          title,
          body,
          tag: 'akin-test-push',
          url: '/ders-programi',
        });
        return {
          ok: localOk,
          mode: localOk ? 'local' : 'failed',
        };
      } finally {
        setTestingServerPush(false);
      }
    },
    [currentUser]
  );

  return {
    isSupported,
    permission,
    preferences,
    isPushActive,
    fcmToken,
    webPushEndpoint: webPushSub?.endpoint ?? null,
    activeChannelMode,
    pushPlatform,
    serverConfig,
    hasVapidKey,
    subscribing,
    testingServerPush,
    enablePushNotifications,
    disablePushNotifications,
    updatePreferences,
    sendTestNotification,
  };
}
