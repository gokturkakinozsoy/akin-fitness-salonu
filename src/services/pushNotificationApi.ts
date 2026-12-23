import { auth } from '../firebase';

export interface ServerPushConfigResponse {
  ok: boolean;
  vapidPublicKey: string | null;
  webPushConfigured: boolean;
  fcmConfigured: boolean;
  apnsConfigured: boolean;
  anyServerChannelConfigured: boolean;
}

export interface ServerPushDispatchChannels {
  webpush: number;
  fcm: number;
  apns: number;
}

export interface ServerPushDispatchStatus {
  attempted: boolean;
  sent: boolean;
  configured: boolean;
  sentCount?: number;
  failedCount?: number;
  cleanedStaleCount?: number;
  channels?: ServerPushDispatchChannels;
  configuredChannels?: Array<'webpush' | 'fcm' | 'apns'>;
  reason?: string;
}

export interface ServerPushDispatchResponse {
  ok: boolean;
  push: ServerPushDispatchStatus;
}

const DEFAULT_SERVER_PUSH_CONFIG: ServerPushConfigResponse = {
  ok: false,
  vapidPublicKey: null,
  webPushConfigured: false,
  fcmConfigured: false,
  apnsConfigured: false,
  anyServerChannelConfigured: false,
};

let cachedPushConfig: ServerPushConfigResponse | null = null;
let cachedPushConfigAt = 0;
const CONFIG_CACHE_TTL_MS = 60_000;

export async function fetchServerPushConfig(
  forceRefresh = false
): Promise<ServerPushConfigResponse> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedPushConfig &&
    now - cachedPushConfigAt < CONFIG_CACHE_TTL_MS
  ) {
    return cachedPushConfig;
  }

  try {
    const res = await fetch('/api/notifications/push-config', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return DEFAULT_SERVER_PUSH_CONFIG;
    }
    const data = (await res.json()) as Partial<ServerPushConfigResponse>;
    const normalized: ServerPushConfigResponse = {
      ok: Boolean(data.ok),
      vapidPublicKey:
        typeof data.vapidPublicKey === 'string' && data.vapidPublicKey.trim()
          ? data.vapidPublicKey.trim()
          : null,
      webPushConfigured: Boolean(data.webPushConfigured),
      fcmConfigured: Boolean(data.fcmConfigured),
      apnsConfigured: Boolean(data.apnsConfigured),
      anyServerChannelConfigured: Boolean(data.anyServerChannelConfigured),
    };
    cachedPushConfig = normalized;
    cachedPushConfigAt = now;
    return normalized;
  } catch {
    return DEFAULT_SERVER_PUSH_CONFIG;
  }
}

function sanitizeClientRelativeUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && trimmed.length <= 120) {
    return trimmed;
  }
  return '/profil';
}

export async function dispatchServerPushNotification(params: {
  recipientUserId: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<ServerPushDispatchResponse | null> {
  const currentUser = auth.currentUser;
  if (!currentUser || !params.recipientUserId) return null;

  try {
    const idToken = await currentUser.getIdToken();
    if (!idToken) return null;

    const res = await fetch('/api/notifications/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        recipientUserId: params.recipientUserId,
        title: params.title.trim().slice(0, 120),
        body: params.body.trim().slice(0, 300),
        url: sanitizeClientRelativeUrl(params.url),
        tag: (params.tag || 'akin-fitness-push').slice(0, 80),
      }),
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as ServerPushDispatchResponse;
    return data;
  } catch {
    return null;
  }
}
