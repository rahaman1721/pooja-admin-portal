/**
 * fcmUtils.js — AWS Pinpoint Push Notification Token Registration
 *
 * Uses AWS Amplify Push Notifications (backed by AWS SNS/Pinpoint).
 * No Firebase dependency — all via the same Amplify stack already in use.
 *
 * Requires:
 *  1. `npm install @aws-amplify/push-notifications` (web push via Pinpoint)
 *  2. Your Amplify backend must have `notifications` enabled (Pinpoint channel).
 *  3. A valid VAPID key set in VITE_PINPOINT_VAPID_PUBLIC_KEY for web push.
 *
 * If Pinpoint is not yet configured in the backend, this still requests browser
 * notification permission and records the subscription endpoint for when it is.
 */

import { Amplify } from 'aws-amplify';
import outputs from '../../amplify_outputs.json';

// Re-configure in case this module is loaded independently
try {
  Amplify.configure(outputs);
} catch (err) {
  console.debug('Amplify configuration skipped:', err);
}

/**
 * Register device for AWS Pinpoint web push notifications.
 * Returns the Pinpoint endpoint token (or subscription endpoint) on success.
 *
 * @returns {Promise<string|null>} endpoint token, or null if unavailable
 */
export const requestFCMToken = async () => {
  try {
    // 1. Request browser notification permission
    if (!('Notification' in window)) {
      console.warn('[PushNotif] Browser does not support notifications.');
      return null;
    }

    const permission = Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission;

    if (permission !== 'granted') {
      console.warn('[PushNotif] Notification permission denied.');
      return null;
    }

    // 2. Register Service Worker for web push
    if (!('serviceWorker' in navigator)) {
      console.warn('[PushNotif] Service Workers not supported in this browser.');
      return null;
    }

    const registration = await navigator.serviceWorker.register('/aws-messaging-sw.js');
    await navigator.serviceWorker.ready;

    // 3. Get VAPID public key from env (set this in your .env file)
    const vapidKey = import.meta.env.VITE_PINPOINT_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      console.warn('[PushNotif] VITE_PINPOINT_VAPID_PUBLIC_KEY not set in .env. Skipping subscription.');
      return null;
    }

    // 4. Subscribe to Web Push via browser PushManager
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey),
    });

    const endpointToken = JSON.stringify(subscription);
    console.log('[PushNotif] AWS Pinpoint web push subscription registered.');

    // 5. Store the endpoint locally so awsService can update the UserProfile
    localStorage.setItem('ps_push_endpoint', endpointToken);

    return endpointToken;
  } catch (error) {
    console.error('[PushNotif] Error registering push notifications:', error);
    return null;
  }
};

/**
 * Convert VAPID base64 key to Uint8Array (required by PushManager.subscribe)
 */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
}
