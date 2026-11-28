import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

import { awsService } from '../services/awsService';

const BUYER_KEY  = 'ps_buyer_notifications';
const SELLER_KEY = 'ps_seller_notifications';

const _get  = (key) => JSON.parse(localStorage.getItem(key) || '[]');
const _save = (key, data) => localStorage.setItem(key, JSON.stringify(data));

export const syncNotificationsFromAWS = async (role) => {
    try {
        const userId = localStorage.getItem('ps_user_id');
        if (!userId) return;
        
        const awsNotifs = await awsService.fetchNotifications();
        if (awsNotifs && awsNotifs.length > 0) {
            const myNotifs = awsNotifs.filter(n => n.userId === userId || (n.userId === 'system' && n.type === 'system'));
            
            const key = role === 'seller' ? SELLER_KEY : BUYER_KEY;
            const localNotifs = _get(key);
            const existingIds = new Set(localNotifs.map(n => n.notificationId || String(n.id)));
            
            const newNotifs = myNotifs
                .filter(n => !existingIds.has(n.notificationId))
                .map(n => ({
                    id: n.notificationId || Date.now(),
                    notificationId: n.notificationId,
                    type: n.type || 'system',
                    title: n.title,
                    body: n.message,
                    read: n.isRead || false,
                    timestamp: n.createdAt
                }));

            if (newNotifs.length > 0) {
                const merged = [...newNotifs, ...localNotifs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                _save(key, merged);
                // Dispatch event so UI updates
                window.dispatchEvent(new CustomEvent('ps:toast', { detail: { silent: true } }));
            }
        }
    } catch (e) {
        console.warn('AWS Notification sync failed:', e);
    }
};

// Fires a native OS notification if on a native platform
const _native = async (title, body) => {
    if (!Capacitor.isNativePlatform()) return;

    try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display === 'granted') {
            await LocalNotifications.schedule({
                notifications: [
                    {
                        title,
                        body,
                        id: Math.floor(Math.random() * 1000000),
                        schedule: { at: new Date(Date.now() + 500) }, // Fire almost immediately
                        sound: 'default',
                        attachments: [],
                        actionTypeId: '',
                        extra: null,
                    }
                ]
            });
        }
    } catch (err) {
        console.error('Failed to schedule native notification:', err);
    }
};

// Fires a DOM event so the global ToastProvider can display a banner without
// requiring React to be imported into this utility module.
const _toast = (notif) =>
    window.dispatchEvent(new CustomEvent('ps:toast', { detail: notif }));

// Generic writers

export const addBuyerNotification = (notif) => {
    const list = _get(BUYER_KEY);
    list.unshift({ id: Date.now(), timestamp: new Date().toISOString(), read: false, ...notif });
    _save(BUYER_KEY, list);
    _toast({ ...notif, intendedRole: 'buyer' });
    _native(notif.title, notif.body);
};

export const addSellerNotification = (notif) => {
    const list = _get(SELLER_KEY);
    list.unshift({ id: Date.now(), timestamp: new Date().toISOString(), read: false, ...notif });
    _save(SELLER_KEY, list);
    _toast({ ...notif, intendedRole: 'seller' });
    _native(notif.title, notif.body);
};

// Typed helpers (enforce consistent schema per event type)

export const fireScanNotification = (role, { score, grade, batchName }) => {
    const notif = {
        type: 'scan',
        title: 'AI Scan Complete',
        body: `${batchName || 'Your batch'} scored ${score}% — Grade ${grade || 'A'}.`,
    };
    role === 'seller' ? addSellerNotification(notif) : addBuyerNotification(notif);
};

export const fireOrderNotification = (role, { orderId, status, party }) => {
    const notif = {
        type: 'order',
        title: 'Order Update',
        body: `Order ${orderId} for ${party} is now ${status}.`,
        orderId,
    };
    role === 'seller' ? addSellerNotification(notif) : addBuyerNotification(notif);
};

export const firePaymentNotification = (role, { amount, party, orderId }) => {
    const notif = {
        type: 'money',
        title: role === 'seller' ? 'Payment Received' : 'Payment Sent',
        body: role === 'seller'
            ? `₹${Number(amount).toLocaleString('en-IN')} received from ${party}.`
            : `₹${Number(amount).toLocaleString('en-IN')} sent to ${party}.`,
        amount,
        orderId,
    };
    role === 'seller' ? addSellerNotification(notif) : addBuyerNotification(notif);
};

export const fireSystemNotification = (role, { title, body }) => {
    const notif = { type: 'system', title, body };
    role === 'seller' ? addSellerNotification(notif) : addBuyerNotification(notif);
};

export const fireMessageNotification = (role, { senderName, snippet, convoId }) => {
    const notif = {
        type: 'message',
        title: `New Message from ${senderName}`,
        body: snippet.length > 60 ? snippet.slice(0, 57) + '…' : snippet,
        convoId,
    };
    // Fire toast, but don't add to notification history (keeps bell badge accurate)
    _toast({ ...notif, intendedRole: role });
};

export const fireOfferNotification = (role, { senderName, offerPrice, batchName, convoId }) => {
    const notif = {
        type: 'offer',
        title: `New Offer from ${senderName}`,
        body: `${senderName} offered ${offerPrice} for ${batchName}.`,
        offerPrice,
        batchName,
        convoId,
    };
    role === 'seller' ? addSellerNotification(notif) : addBuyerNotification(notif);
};

// Readers

export const getBuyerNotifications  = () => _get(BUYER_KEY);
export const getSellerNotifications = () => _get(SELLER_KEY);

export const getUnreadCount = (role) =>
    _get(role === 'seller' ? SELLER_KEY : BUYER_KEY).filter(n => !n.read).length;

// Mutators

export const markAllRead = (role) => {
    const key = role === 'seller' ? SELLER_KEY : BUYER_KEY;
    _save(key, _get(key).map(n => ({ ...n, read: true })));
};

export const markOneRead = (role, id) => {
    const key = role === 'seller' ? SELLER_KEY : BUYER_KEY;
    _save(key, _get(key).map(n => n.id === id ? { ...n, read: true } : n));
};

export const deleteNotification = (role, id) => {
    const key = role === 'seller' ? SELLER_KEY : BUYER_KEY;
    _save(key, _get(key).filter(n => n.id !== id));
};

export const requestNotificationPermission = async () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
        const perm = await LocalNotifications.requestPermissions();
        return perm.display;
    } catch (err) {
        console.error('Error requesting notification permissions:', err);
    }
};
