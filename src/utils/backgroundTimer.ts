// Reliable Background Rest Timer: Service Worker (/sw.js) + Web Push + TimestampTrigger Fallback + WakeLock

let sharedAudioCtx: AudioContext | null = null;
let wakeLockSentinel: { release: () => Promise<void>; addEventListener: (e: string, cb: () => void) => void } | null = null;
let cachedSubscription: PushSubscription | null = null;

export const isIOSDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
};

export const isIOSChrome = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return isIOSDevice() && /CriOS/.test(navigator.userAgent);
};

export const getNotificationPermissionState = (): NotificationPermission | 'unsupported' => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
};

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export const registerPushServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;
    return reg;
  } catch (err) {
    console.warn('[PushSW] Registration failed:', err);
    return null;
  }
};

export const subscribeToWebPush = async (): Promise<PushSubscription | null> => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return null;
  }
  if (Notification.permission !== 'granted') {
    return null;
  }

  try {
    const reg = (await navigator.serviceWorker.getRegistration('/')) || (await registerPushServiceWorker());
    if (!reg || !reg.pushManager) return null;

    const existing = await reg.pushManager.getSubscription();
    if (existing) {
      cachedSubscription = existing;
      return existing;
    }

    const res = await fetch('/api/push/vapid-public-key');
    if (!res.ok) return null;
    const { publicKey } = (await res.json()) as { publicKey?: string };
    if (!publicKey) return null;

    const applicationServerKey = urlBase64ToUint8Array(publicKey);
    const subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey as BufferSource
    });

    cachedSubscription = subscription;
    return subscription;
  } catch (err) {
    console.warn('[WebPush] Subscribe failed:', err);
    return null;
  }
};

export const requestNotificationAndPushSubscription = async (): Promise<{
  permission: NotificationPermission | 'unsupported';
  subscription: PushSubscription | null;
}> => {
  // Unlock Web Audio context for foreground gong feedback
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
      }
      if (sharedAudioCtx.state === 'suspended') {
        await sharedAudioCtx.resume();
      }
    }
  } catch {
    // Ignore audio context restriction
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { permission: 'unsupported', subscription: null };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = Notification.permission;
    }
  }

  if (permission === 'granted') {
    const subscription = await subscribeToWebPush();
    return { permission, subscription };
  }

  return { permission, subscription: null };
};

export const scheduleBackgroundRestPush = async (
  durationSec: number,
  label: string,
  clientKey?: string
): Promise<{ mode: 'web-push' | 'sw-fallback' | 'none' }> => {
  const cleanSec = Math.max(1, Math.round(durationSec));
  const durationMs = cleanSec * 1000;
  const fireAtMs = Date.now() + durationMs;

  if (getNotificationPermissionState() !== 'granted') {
    return { mode: 'none' };
  }

  const subscription = cachedSubscription || (await subscribeToWebPush());

  // 1. Primary path: Schedule Web Push on Express backend (works even if TikTok/iOS/Android suspends browser)
  if (subscription) {
    try {
      const response = await fetch('/api/push/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          durationMs,
          fireAtMs,
          label,
          clientKey
        })
      });
      if (response.ok) {
        // Cancel any local fallback so we never double-notify
        postMessageToServiceWorker({ type: 'CANCEL_LOCAL_FALLBACK' });
        return { mode: 'web-push' };
      }
    } catch {
      // Fall through to local SW fallback when offline
    }
  }

  // 2. Fallback path: Service Worker TimestampTrigger / local timeout when offline or Push unavailable
  postMessageToServiceWorker({
    type: 'SCHEDULE_LOCAL_FALLBACK',
    fireAtMs,
    label
  });
  return { mode: 'sw-fallback' };
};

export const cancelBackgroundRestPush = async (clientKey?: string): Promise<void> => {
  postMessageToServiceWorker({ type: 'CANCEL_LOCAL_FALLBACK' });

  const endpoint = cachedSubscription?.endpoint;
  if (!endpoint && !clientKey) return;

  try {
    await fetch('/api/push/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint, clientKey })
    });
  } catch {
    // Ignore offline cancel error
  }
};

export const sendTestWebPush = async (): Promise<boolean> => {
  const subscription = cachedSubscription || (await subscribeToWebPush());
  if (!subscription) return false;
  try {
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: subscription.toJSON() })
    });
    return res.ok;
  } catch {
    return false;
  }
};

function postMessageToServiceWorker(message: Record<string, unknown>) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready
    .then((reg) => {
      const target = reg.active || navigator.serviceWorker.controller;
      if (target) {
        target.postMessage(message);
      }
    })
    .catch(() => {});
}

/**
 * Screen Wake Lock: Keeps the mobile screen alive during workout / rest periods.
 */
export const requestScreenWakeLock = async (): Promise<boolean> => {
  if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: {
          request: (type: 'screen') => Promise<{
            release: () => Promise<void>;
            addEventListener: (e: string, cb: () => void) => void;
          }>;
        };
      };
      if (!nav.wakeLock) return false;
      wakeLockSentinel = await nav.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
      return true;
    } catch {
      return false;
    }
  }
  return false;
};

export const releaseScreenWakeLock = async (): Promise<void> => {
  if (wakeLockSentinel) {
    try {
      await wakeLockSentinel.release();
    } catch {
      // Ignore release error
    }
    wakeLockSentinel = null;
  }
};

export const isWakeLockSupported = (): boolean => {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
};

/**
 * Foreground Gym Bell Alert Sound (880Hz -> 1046Hz -> 1318Hz -> Gong)
 */
export const playRestFinishedAlertSound = () => {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([500, 150, 500, 150, 700]);
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    const now = sharedAudioCtx.currentTime;
    const freqs = [880, 1046.5, 1318.51];
    freqs.forEach((freq, idx) => {
      if (!sharedAudioCtx) return;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.18);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.2);
    });

    const gongOsc = sharedAudioCtx.createOscillator();
    const gongGain = sharedAudioCtx.createGain();
    gongOsc.type = 'sine';
    gongOsc.frequency.setValueAtTime(587.33, now + 0.52);
    gongGain.gain.setValueAtTime(0.001, now + 0.52);
    gongGain.gain.exponentialRampToValueAtTime(0.32, now + 0.56);
    gongGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    gongOsc.connect(gongGain);
    gongGain.connect(sharedAudioCtx.destination);
    gongOsc.start(now + 0.52);
    gongOsc.stop(now + 1.5);
  } catch {
    // Ignore audio context restriction
  }
};

/**
 * Trigger foreground gong + local notification if tab is active (Web Push handles suspended background).
 */
export const triggerTimerFinishedNotification = (label: string) => {
  playRestFinishedAlertSound();

  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted' &&
    document.visibilityState === 'visible'
  ) {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          const notifOptions = {
            body: `${label || 'Série suivante prête'} · Retourne sous la barre !`,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: 'ironpulse-rest-finished',
            renotify: true,
            requireInteraction: true,
            vibrate: [500, 150, 500, 150, 700]
          } as NotificationOptions;
          return reg.showNotification('IronPulse — Repos terminé !', notifOptions);
        })
        .catch(() => {});
    }
  }
};

/**
 * High-precision Web Worker interval ticker to keep wall-clock countdown smooth while app is open.
 */
export const createBackgroundTickerWorker = (onTick: () => void): (() => void) => {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    const id = window.setInterval(onTick, 500);
    return () => window.clearInterval(id);
  }

  try {
    const workerCode = `
      let timerId = setInterval(() => {
        self.postMessage('tick');
      }, 500);
      self.onmessage = () => {
        clearInterval(timerId);
      };
    `;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    const worker = new Worker(blobUrl);
    worker.onmessage = () => onTick();

    return () => {
      worker.postMessage('stop');
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
    };
  } catch {
    const id = window.setInterval(onTick, 500);
    return () => window.clearInterval(id);
  }
};
