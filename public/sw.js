// IronPulse Service Worker — Reliable Background Web Push & TimestampTrigger Fallback

let localFallbackTimeout = null;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Listen for Web Push events from the IronPulse backend (works even when app is suspended by TikTok/OS)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'IronPulse — Repos terminé !',
    body: 'Ton temps de récupération est écoulé. C’est reparti !',
    tag: 'ironpulse-rest-finished',
    url: '/'
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const options = {
    body: payload.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag || 'ironpulse-rest-finished',
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [500, 150, 500, 150, 700],
    data: {
      url: payload.url || '/',
      firedAt: Date.now()
    }
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(payload.title, options),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'REST_TIMER_EXPIRED', label: payload.label || '' });
        });
      })
    ])
  );
});

// Focus or reopen IronPulse when user taps the notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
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

// Optional local fallback via Notification Triggers (TimestampTrigger) or SW timeout when offline / no Web Push
self.addEventListener('message', (event) => {
  const data = event.data || {};

  if (data.type === 'CANCEL_LOCAL_FALLBACK') {
    if (localFallbackTimeout) {
      clearTimeout(localFallbackTimeout);
      localFallbackTimeout = null;
    }
    self.registration
      .getNotifications({ tag: 'ironpulse-rest-finished', includeTriggered: true })
      .then((notifs) => notifs.forEach((n) => n.close()))
      .catch(() => {});
    return;
  }

  if (data.type === 'SCHEDULE_LOCAL_FALLBACK') {
    if (localFallbackTimeout) {
      clearTimeout(localFallbackTimeout);
      localFallbackTimeout = null;
    }

    const fireAtMs = Number(data.fireAtMs) || Date.now() + 60000;
    const label = data.label || 'Série suivante prête';
    const title = 'IronPulse — Repos terminé !';
    const baseOptions = {
      body: `${label} · Retourne sous la barre !`,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'ironpulse-rest-finished',
      renotify: true,
      requireInteraction: true,
      silent: false,
      vibrate: [500, 150, 500, 150, 700],
      data: { url: '/' }
    };

    // Prefer native Notification Triggers API (TimestampTrigger) when available
    if (typeof self.TimestampTrigger === 'function') {
      event.waitUntil(
        self.registration
          .showNotification(title, {
            ...baseOptions,
            showTrigger: new self.TimestampTrigger(fireAtMs)
          })
          .catch(() => {})
      );
      return;
    }

    // Standard SW timeout fallback when offline / Push unavailable
    const delayMs = Math.max(500, fireAtMs - Date.now());
    localFallbackTimeout = setTimeout(() => {
      localFallbackTimeout = null;
      self.registration.showNotification(title, baseOptions).catch(() => {});
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'REST_TIMER_EXPIRED', label });
        });
      });
    }, delayMs);
  }
});

// Le navigateur a renouvelé / révoqué l'abonnement : on en recrée un tout de suite
// avec la clé VAPID actuelle du serveur. Le client renverra le nouvel abonnement
// au prochain repos (le serveur ne stocke pas les abonnements).
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    fetch('/api/push/vapid-public-key')
      .then((res) => res.json())
      .then(({ publicKey }) => {
        if (!publicKey) return undefined;
        const padding = '='.repeat((4 - (publicKey.length % 4)) % 4);
        const raw = atob((publicKey + padding).replace(/-/g, '+').replace(/_/g, '/'));
        const key = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i += 1) key[i] = raw.charCodeAt(i);
        return self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key
        });
      })
      .catch(() => undefined)
  );
});
