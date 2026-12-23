/* eslint-disable no-restricted-globals */
/**
 * Akın Fitness Salonu — İzole Web Push (VAPID RFC 8291 / Safari APNs / FCM) Service Worker
 * Scope: /firebase-cloud-messaging-push-scope
 * Ana PWA Workbox önbelleğiyle çakışmadan yalnızca sunucu taraflı push bildirimlerini işler.
 */

function sanitizeTargetUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '/profil';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && trimmed.length <= 160) {
    return trimmed;
  }
  return '/profil';
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = {
        title: 'Akın Fitness Salonu',
        body: event.data.text(),
      };
    }
  }

  const notif = payload.notification || {};
  const data = payload.data || {};
  const title =
    payload.title || notif.title || data.title || 'Akın Fitness Salonu';
  const body =
    payload.body ||
    notif.body ||
    data.body ||
    'Yaklaşan antrenman veya randevunuz için yeni bir bildiriminiz var.';
  const targetUrl = sanitizeTargetUrl(
    payload.url || data.url || (payload.fcmOptions && payload.fcmOptions.link) || '/ders-programi'
  );
  const tag = payload.tag || data.tag || 'akin-fitness-push';
  const icon = payload.icon || notif.icon || '/pwa-192x192.png';
  const badge = payload.badge || '/pwa-192x192.png';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge,
      tag,
      renotify: true,
      vibrate: [140, 60, 140],
      data: { url: targetUrl },
      actions: [
        { action: 'open', title: 'Uygulamada Aç' },
        { action: 'dismiss', title: 'Kapat' },
      ],
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') {
    return;
  }

  const safePath = sanitizeTargetUrl(
    event.notification.data && event.notification.data.url
  );
  const targetUrl = new URL(safePath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin) && 'focus' in client) {
            if ('navigate' in client && client.url !== targetUrl) {
              return client
                .navigate(targetUrl)
                .then((navigated) => navigated && navigated.focus());
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  const applicationServerKey =
    event.oldSubscription &&
    event.oldSubscription.options &&
    event.oldSubscription.options.applicationServerKey;

  event.waitUntil(
    (async () => {
      try {
        if (applicationServerKey && self.registration.pushManager) {
          await self.registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey,
          });
        }
        const clients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of clients) {
          client.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED' });
        }
      } catch {
        // İstemci bir sonraki açılışta aboneliği yeniden eşitleyecek
      }
    })()
  );
});
