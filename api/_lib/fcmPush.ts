import crypto from 'crypto';
import fs from 'fs';
import http2 from 'http2';
import path from 'path';
import { sendNotification } from 'web-push';

export interface PushChannelCounts {
  webpush: number;
  fcm: number;
  apns: number;
}

export interface ServerPushConfigStatus {
  vapidPublicKey: string | null;
  webPushConfigured: boolean;
  fcmConfigured: boolean;
  apnsConfigured: boolean;
  anyServerChannelConfigured: boolean;
}

export interface PushDispatchStatus {
  attempted: boolean;
  sent: boolean;
  configured: boolean;
  sentCount?: number;
  failedCount?: number;
  cleanedStaleCount?: number;
  channels?: PushChannelCounts;
  configuredChannels?: Array<'webpush' | 'fcm' | 'apns'>;
  reason?: string;
}

interface ServiceAccountJson {
  project_id?: string;
  client_email?: string;
  private_key?: string;
}

interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

interface ApnsConfig {
  keyId: string;
  teamId: string;
  bundleId: string;
  privateKey: string;
  useSandbox: boolean;
}

interface StoredPushDevice {
  docName: string;
  deviceId: string;
  enabled: boolean;
  endpoint?: string;
  p256dh?: string;
  auth?: string;
  fcmToken?: string;
  apnsToken?: string;
  platform?: string;
}

interface FirestoreListSubscriptionsResponse {
  documents?: Array<{
    name?: string;
    fields?: {
      deviceId?: { stringValue?: string };
      enabled?: { booleanValue?: boolean };
      endpoint?: { stringValue?: string };
      p256dh?: { stringValue?: string };
      auth?: { stringValue?: string };
      fcmToken?: { stringValue?: string };
      apnsToken?: { stringValue?: string };
      platform?: { stringValue?: string };
    };
  }>;
}

function getFirebaseProjectAndDb(): { projectId: string; databaseId: string } {
  let projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '';
  let databaseId =
    process.env.FIREBASE_DATABASE_ID || process.env.VITE_FIREBASE_DATABASE_ID || '';

  if (!projectId || !databaseId) {
    try {
      const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as {
          projectId?: string;
          firestoreDatabaseId?: string;
        };
        projectId = projectId || parsed.projectId || '';
        databaseId = databaseId || parsed.firestoreDatabaseId || '(default)';
      }
    } catch {
      // ignore missing config
    }
  }

  return {
    projectId,
    databaseId: databaseId || '(default)',
  };
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function parseVapidConfigFromEnv(): VapidConfig | null {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (!publicKey || !privateKey) return null;

  const rawSubject = (
    process.env.VAPID_SUBJECT || 'mailto:bildirim@akinfitness.com'
  ).trim();
  const subject =
    rawSubject.startsWith('mailto:') || rawSubject.startsWith('https://')
      ? rawSubject
      : 'mailto:bildirim@akinfitness.com';

  return { publicKey, privateKey, subject };
}

function parseServiceAccountFromEnv(): ServiceAccountJson | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ServiceAccountJson;
    if (!parsed.client_email || !parsed.private_key) return null;
    return {
      project_id: parsed.project_id,
      client_email: parsed.client_email,
      private_key: parsed.private_key.replace(/\\n/g, '\n'),
    };
  } catch {
    return null;
  }
}

function parseApnsConfigFromEnv(): ApnsConfig | null {
  const keyId = (process.env.APNS_KEY_ID || '').trim();
  const teamId = (process.env.APNS_TEAM_ID || '').trim();
  const bundleId = (process.env.APNS_BUNDLE_ID || '').trim();
  const privateKey = (process.env.APNS_PRIVATE_KEY || '')
    .trim()
    .replace(/\\n/g, '\n');

  if (!keyId || !teamId || !bundleId || !privateKey) {
    return null;
  }

  return {
    keyId,
    teamId,
    bundleId,
    privateKey,
    useSandbox: process.env.APNS_USE_SANDBOX === 'true',
  };
}

export function getServerPushConfigStatus(): ServerPushConfigStatus {
  const vapid = parseVapidConfigFromEnv();
  const fcm = parseServiceAccountFromEnv();
  const apns = parseApnsConfigFromEnv();
  const webPushConfigured = Boolean(vapid);
  const fcmConfigured = Boolean(fcm);
  const apnsConfigured = Boolean(apns);

  return {
    vapidPublicKey: vapid ? vapid.publicKey : null,
    webPushConfigured,
    fcmConfigured,
    apnsConfigured,
    anyServerChannelConfigured: webPushConfigured || fcmConfigured || apnsConfigured,
  };
}

/**
 * SSRF koruması: Yalnızca standart Web Push sağlayıcılarına ait
 * güvenilir HTTPS uç noktalarına istek gönderilmesine izin verir.
 */
export function isTrustedWebPushEndpoint(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.length > 1024) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;

    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.includes(':') ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host)
    ) {
      return false;
    }

    const exactAllowedHosts = new Set([
      'fcm.googleapis.com',
      'android.googleapis.com',
      'updates.push.services.mozilla.com',
      'web.push.apple.com',
    ]);
    if (exactAllowedHosts.has(host)) return true;

    const suffixAllowedHosts = [
      '.push.apple.com',
      '.notify.windows.com',
      '.push.services.mozilla.com',
    ];
    return suffixAllowedHosts.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

function sanitizeRelativePushUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && trimmed.length <= 120) {
    return trimmed;
  }
  return '/profil';
}

function sanitizePushTopic(raw?: string): string | undefined {
  const cleaned = (raw || '')
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, 32);
  return cleaned.length > 0 ? cleaned : undefined;
}

async function mintGoogleAccessToken(sa: ServiceAccountJson): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope:
        'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(sa.private_key!));

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${signingInput}.${signature}`,
    }).toString(),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`OAuth2 token HTTP ${res.status}: ${txt.slice(0, 120)}`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Google OAuth2 access_token alınamadı.');
  }
  return data.access_token;
}

function mintApnsProviderJwt(apns: ApnsConfig): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(
    JSON.stringify({ alg: 'ES256', kid: apns.keyId, typ: 'JWT' })
  );
  const claim = base64UrlEncode(
    JSON.stringify({ iss: apns.teamId, iat: nowSec })
  );
  const signingInput = `${header}.${claim}`;

  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: apns.privateKey,
    dsaEncoding: 'ieee-p1363',
  });

  return `${signingInput}.${base64UrlEncode(signature)}`;
}

async function fetchUserPushDevices(params: {
  projectId: string;
  databaseId: string;
  recipientUserId: string;
  bearerToken: string;
}): Promise<StoredPushDevice[]> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    params.projectId
  )}/databases/${encodeURIComponent(
    params.databaseId
  )}/documents/users/${encodeURIComponent(
    params.recipientUserId
  )}/pushSubscriptions?pageSize=25`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${params.bearerToken}` },
  });
  if (!res.ok) return [];

  const body = (await res.json()) as FirestoreListSubscriptionsResponse;
  const devices: StoredPushDevice[] = [];

  for (const doc of body.documents || []) {
    const enabled = doc.fields?.enabled?.booleanValue !== false;
    if (!enabled) continue;

    const docName = doc.name || '';
    const fallbackDeviceId = docName.split('/').pop() || '';
    const deviceId = doc.fields?.deviceId?.stringValue?.trim() || fallbackDeviceId;
    if (!deviceId) continue;

    devices.push({
      docName,
      deviceId,
      enabled,
      endpoint: doc.fields?.endpoint?.stringValue?.trim() || undefined,
      p256dh: doc.fields?.p256dh?.stringValue?.trim() || undefined,
      auth: doc.fields?.auth?.stringValue?.trim() || undefined,
      fcmToken: doc.fields?.fcmToken?.stringValue?.trim() || undefined,
      apnsToken: doc.fields?.apnsToken?.stringValue?.trim() || undefined,
      platform: doc.fields?.platform?.stringValue?.trim() || undefined,
    });
  }

  return devices;
}

async function deleteStaleSubscriptionDoc(
  docName: string,
  bearerToken: string | null
): Promise<boolean> {
  if (!docName || !bearerToken) return false;
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/${docName}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function sendStandardWebPush(params: {
  vapid: VapidConfig;
  endpoint: string;
  p256dh: string;
  auth: string;
  title: string;
  body: string;
  url: string;
  tag: string;
}): Promise<{ ok: boolean; stale: boolean }> {
  if (!isTrustedWebPushEndpoint(params.endpoint)) {
    return { ok: false, stale: false };
  }

  const payload = JSON.stringify({
    title: params.title,
    body: params.body,
    url: params.url,
    tag: params.tag,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    timestamp: Date.now(),
  });

  try {
    await sendNotification(
      {
        endpoint: params.endpoint,
        keys: {
          p256dh: params.p256dh,
          auth: params.auth,
        },
      },
      payload,
      {
        TTL: 3600,
        urgency: 'high',
        topic: sanitizePushTopic(params.tag),
        vapidDetails: {
          subject: params.vapid.subject,
          publicKey: params.vapid.publicKey,
          privateKey: params.vapid.privateKey,
        },
      }
    );
    return { ok: true, stale: false };
  } catch (err: unknown) {
    const statusCode =
      typeof err === 'object' && err !== null && 'statusCode' in err
        ? Number((err as { statusCode?: number }).statusCode)
        : 0;
    return {
      ok: false,
      stale: statusCode === 404 || statusCode === 410,
    };
  }
}

async function sendFcmV1Push(params: {
  projectId: string;
  accessToken: string;
  token: string;
  title: string;
  body: string;
  url: string;
  tag: string;
}): Promise<{ ok: boolean; stale: boolean }> {
  const fcmRes = await fetch(
    `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
      params.projectId
    )}/messages:send`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token: params.token,
          notification: {
            title: params.title,
            body: params.body,
          },
          data: {
            title: params.title,
            body: params.body,
            url: params.url,
            tag: params.tag,
          },
          android: {
            priority: 'HIGH',
          },
          webpush: {
            headers: {
              Urgency: 'high',
              TTL: '3600',
            },
            fcm_options: {
              link: params.url,
            },
          },
          apns: {
            headers: {
              'apns-priority': '10',
              'apns-push-type': 'alert',
            },
            payload: {
              aps: {
                sound: 'default',
                badge: 1,
              },
            },
          },
        },
      }),
    }
  );

  if (fcmRes.ok) {
    return { ok: true, stale: false };
  }

  const errText = await fcmRes.text().catch(() => '');
  const isStale =
    fcmRes.status === 404 ||
    fcmRes.status === 410 ||
    errText.includes('UNREGISTERED');

  return { ok: false, stale: isStale };
}

async function sendDirectApnsPush(params: {
  apns: ApnsConfig;
  apnsToken: string;
  title: string;
  body: string;
  url: string;
  tag: string;
}): Promise<{ ok: boolean; stale: boolean }> {
  if (!/^[a-fA-F0-9]{32,256}$/.test(params.apnsToken)) {
    return { ok: false, stale: false };
  }

  const authority = params.apns.useSandbox
    ? 'https://api.sandbox.push.apple.com'
    : 'https://api.push.apple.com';
  const jwt = mintApnsProviderJwt(params.apns);
  const payload = JSON.stringify({
    aps: {
      alert: {
        title: params.title,
        body: params.body,
      },
      sound: 'default',
      badge: 1,
      'thread-id': params.tag,
    },
    url: params.url,
    tag: params.tag,
  });

  return new Promise((resolve) => {
    const client = http2.connect(authority);
    let settled = false;

    const finish = (result: { ok: boolean; stale: boolean }) => {
      if (settled) return;
      settled = true;
      try {
        client.close();
      } catch {
        // ignore close error
      }
      resolve(result);
    };

    const timer = setTimeout(() => finish({ ok: false, stale: false }), 7000);

    client.on('error', () => {
      clearTimeout(timer);
      finish({ ok: false, stale: false });
    });

    const req = client.request({
      ':method': 'POST',
      ':path': `/3/device/${encodeURIComponent(params.apnsToken)}`,
      authorization: `bearer ${jwt}`,
      'apns-topic': params.apns.bundleId,
      'apns-push-type': 'alert',
      'apns-priority': '10',
      'content-type': 'application/json',
    });

    let statusCode = 0;
    let bodyText = '';

    req.on('response', (headers) => {
      statusCode = Number(headers[':status'] || 0);
    });
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      bodyText += chunk;
    });
    req.on('end', () => {
      clearTimeout(timer);
      if (statusCode >= 200 && statusCode < 300) {
        finish({ ok: true, stale: false });
        return;
      }
      const isStale =
        statusCode === 410 ||
        bodyText.includes('Unregistered') ||
        bodyText.includes('BadDeviceToken');
      finish({ ok: false, stale: isStale });
    });
    req.on('error', () => {
      clearTimeout(timer);
      finish({ ok: false, stale: false });
    });

    req.write(payload);
    req.end();
  });
}

export async function dispatchPushToUser(params: {
  recipientUserId: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
  callerIdToken?: string;
}): Promise<PushDispatchStatus> {
  const vapid = parseVapidConfigFromEnv();
  const sa = parseServiceAccountFromEnv();
  const apns = parseApnsConfigFromEnv();

  const configuredChannels: Array<'webpush' | 'fcm' | 'apns'> = [];
  if (vapid) configuredChannels.push('webpush');
  if (sa) configuredChannels.push('fcm');
  if (apns) configuredChannels.push('apns');

  if (!params.recipientUserId) {
    return {
      attempted: false,
      sent: false,
      configured: configuredChannels.length > 0,
      configuredChannels,
      reason: 'Alıcı kullanıcı kimliği belirtilmedi.',
    };
  }

  if (configuredChannels.length === 0) {
    return {
      attempted: true,
      sent: false,
      configured: false,
      configuredChannels,
      reason:
        'Sunucu push anahtarları (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY, FIREBASE_SERVICE_ACCOUNT_JSON veya APNS_*) tanımlı değil.',
    };
  }

  const { projectId: cfgProjectId, databaseId } = getFirebaseProjectAndDb();
  const projectId = sa?.project_id || cfgProjectId;
  if (!projectId) {
    return {
      attempted: true,
      sent: false,
      configured: true,
      configuredChannels,
      reason: 'Firebase proje kimliği bulunamadı.',
    };
  }

  const safeUrl = sanitizeRelativePushUrl(params.url);
  const safeTag = (params.tag || 'akin-fitness-push').slice(0, 80);

  try {
    let serviceAccessToken: string | null = null;
    if (sa) {
      try {
        serviceAccessToken = await mintGoogleAccessToken(sa);
      } catch {
        serviceAccessToken = null;
      }
    }

    let devices: StoredPushDevice[] = [];
    let firestoreBearerToken: string | null = null;

    if (serviceAccessToken) {
      devices = await fetchUserPushDevices({
        projectId,
        databaseId,
        recipientUserId: params.recipientUserId,
        bearerToken: serviceAccessToken,
      });
      firestoreBearerToken = serviceAccessToken;
    }

    if (devices.length === 0 && params.callerIdToken) {
      devices = await fetchUserPushDevices({
        projectId,
        databaseId,
        recipientUserId: params.recipientUserId,
        bearerToken: params.callerIdToken,
      });
      firestoreBearerToken = params.callerIdToken;
    }

    if (devices.length === 0) {
      return {
        attempted: true,
        sent: false,
        configured: true,
        configuredChannels,
        sentCount: 0,
        failedCount: 0,
        cleanedStaleCount: 0,
        channels: { webpush: 0, fcm: 0, apns: 0 },
        reason: 'Kullanıcının kayıtlı aktif push cihaz aboneliği bulunmuyor.',
      };
    }

    const channels: PushChannelCounts = { webpush: 0, fcm: 0, apns: 0 };
    let sentCount = 0;
    let failedCount = 0;
    let cleanedStaleCount = 0;

    const seenEndpoints = new Set<string>();
    const seenFcmTokens = new Set<string>();
    const seenApnsTokens = new Set<string>();

    for (const device of devices) {
      let deliveredToDevice = false;
      let attemptedOnDevice = false;
      let shouldDeleteStale = false;

      // 1) Standart Web Push (RFC 8291 VAPID — Chrome/Edge/Firefox/Android + iOS/macOS Safari 16.4+ APNs)
      if (
        vapid &&
        device.endpoint &&
        device.p256dh &&
        device.auth &&
        !seenEndpoints.has(device.endpoint)
      ) {
        seenEndpoints.add(device.endpoint);
        attemptedOnDevice = true;
        const wpRes = await sendStandardWebPush({
          vapid,
          endpoint: device.endpoint,
          p256dh: device.p256dh,
          auth: device.auth,
          title: params.title,
          body: params.body,
          url: safeUrl,
          tag: safeTag,
        });
        if (wpRes.ok) {
          channels.webpush += 1;
          sentCount += 1;
          deliveredToDevice = true;
        } else if (wpRes.stale) {
          shouldDeleteStale = true;
        }
      }

      // 2) FCM HTTP v1 (cihaz Web Push ile zaten teslim almadıysa gönder)
      if (
        !deliveredToDevice &&
        sa &&
        serviceAccessToken &&
        device.fcmToken &&
        device.fcmToken.length >= 20 &&
        !seenFcmTokens.has(device.fcmToken)
      ) {
        seenFcmTokens.add(device.fcmToken);
        attemptedOnDevice = true;
        const fcmRes = await sendFcmV1Push({
          projectId,
          accessToken: serviceAccessToken,
          token: device.fcmToken,
          title: params.title,
          body: params.body,
          url: safeUrl,
          tag: safeTag,
        });
        if (fcmRes.ok) {
          channels.fcm += 1;
          sentCount += 1;
          deliveredToDevice = true;
          shouldDeleteStale = false;
        } else if (fcmRes.stale) {
          shouldDeleteStale = true;
        }
      }

      // 3) Doğrudan Apple APNs HTTP/2 (kayıtlı apnsToken varsa ve henüz teslim alınmadıysa)
      if (
        !deliveredToDevice &&
        apns &&
        device.apnsToken &&
        !seenApnsTokens.has(device.apnsToken)
      ) {
        seenApnsTokens.add(device.apnsToken);
        attemptedOnDevice = true;
        const apnsRes = await sendDirectApnsPush({
          apns,
          apnsToken: device.apnsToken,
          title: params.title,
          body: params.body,
          url: safeUrl,
          tag: safeTag,
        });
        if (apnsRes.ok) {
          channels.apns += 1;
          sentCount += 1;
          deliveredToDevice = true;
          shouldDeleteStale = false;
        } else if (apnsRes.stale) {
          shouldDeleteStale = true;
        }
      }

      if (attemptedOnDevice && !deliveredToDevice) {
        failedCount += 1;
        if (shouldDeleteStale && device.docName) {
          const deleted = await deleteStaleSubscriptionDoc(
            device.docName,
            firestoreBearerToken
          );
          if (deleted) {
            cleanedStaleCount += 1;
          }
        }
      }
    }

    return {
      attempted: true,
      sent: sentCount > 0,
      configured: true,
      configuredChannels,
      sentCount,
      failedCount,
      cleanedStaleCount,
      channels,
      ...(sentCount === 0
        ? {
            reason:
              failedCount > 0
                ? 'Push bildirimi kayıtlı cihazlara iletilemedi (süresi dolmuş abonelikler temizlendi).'
                : 'Kayıtlı cihazlarda aktif sunucu push anahtarı (VAPID/FCM/APNs) bulunmuyor.',
          }
        : {}),
    };
  } catch (err) {
    return {
      attempted: true,
      sent: false,
      configured: true,
      configuredChannels,
      reason:
        err instanceof Error
          ? err.message
          : 'Sunucu push gönderimi başarısız oldu.',
    };
  }
}

// Geriye dönük uyumluluk için mevcut alias
export const dispatchFcmPushToUser = dispatchPushToUser;
