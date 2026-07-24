import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

export function usePushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false);
  const [isSupported, setIsSupported] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window) {
      setIsSupported(true);

      // Register service worker
      navigator.serviceWorker.register('/sw.js').then((reg) => {
        reg.pushManager.getSubscription().then((sub) => {
          setIsSubscribed(!!sub);
        });
      }).catch(() => {
        // Service worker registration fallback
      });
    }
  }, []);

  const subscribeToPush = useCallback(async () => {
    if (!isSupported) return false;

    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);

      if (perm !== 'granted') {
        return false;
      }

      const reg = await navigator.serviceWorker.ready;

      // Get VAPID public key from backend or env
      let vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        try {
          const res = await api.get<{ data: { publicKey: string } }>('/api/notifications/vapid-key');
          vapidKey = res.data?.publicKey;
        } catch {
          // fallback if endpoint not present
        }
      }

      if (!vapidKey) {
        // If no VAPID key is configured, push subscription cannot be completed
        return false;
      }

      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      // Send subscription to backend
      const p256dh = subscription.getKey('p256dh');
      const auth = subscription.getKey('auth');

      await api.post('/api/notifications/devices', {
        device_token: subscription.endpoint,
        device_type: 'web',
        p256dh: p256dh ? arrayBufferToBase64(p256dh) : null,
        auth: auth ? arrayBufferToBase64(auth) : null,
      });

      setIsSubscribed(true);
      return true;
    } catch {
      return false;
    }
  }, [isSupported]);

  return {
    isSupported,
    permission,
    isSubscribed,
    subscribeToPush,
  };
}

// ── Helpers for VAPID Key conversion ──────────────────────────────────────────
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}
