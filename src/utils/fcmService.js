/**
 * FCM Push Notification Service for Pooja Scans AI
 */
import { awsService } from '../services/awsService';

let _fcmToken = null;

export async function initPushNotifications(userId) {
  try {
    const isNative = typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.();
    if (isNative) {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      const permission = await PushNotifications.requestPermissions();
      if (permission.receive !== 'granted') { console.warn('[FCM] Permission denied'); return null; }
      await PushNotifications.register();
      PushNotifications.addListener('registration', async (token) => {
        _fcmToken = token.value;
        localStorage.setItem('ps_fcm_token', _fcmToken);
        if (userId) await awsService.saveFcmToken(userId, _fcmToken);
      });
      PushNotifications.addListener('pushNotificationReceived', (notification) => {
        window.dispatchEvent(new CustomEvent('ps:pushNotification', { detail: notification }));
      });
      PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        window.dispatchEvent(new CustomEvent('ps:notificationTapped', { detail: action.notification }));
      });
      PushNotifications.addListener('registrationError', (err) => { console.error('[FCM] Registration error:', err); });
    } else {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          _fcmToken = `web_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
          localStorage.setItem('ps_fcm_token', _fcmToken);
          if (userId) await awsService.saveFcmToken(userId, _fcmToken);
        }
      }
    }
    return _fcmToken;
  } catch (err) {
    console.warn('[FCM] Init error:', err);
    return null;
  }
}

export function showLocalNotification(title, body, data = {}) {
  try {
    const isNative = window.Capacitor?.isNativePlatform?.();
    if (isNative) {
      import('@capacitor/local-notifications').then(({ LocalNotifications }) => {
        LocalNotifications.schedule({ notifications: [{ title, body, id: Date.now(), extra: data }] });
      }).catch(() => {});
    } else if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/logo192.png', data });
    }
  } catch (err) {
    console.warn('[FCM] showLocalNotification error:', err);
  }
}

export function getFcmToken() {
  return _fcmToken || localStorage.getItem('ps_fcm_token');
}
