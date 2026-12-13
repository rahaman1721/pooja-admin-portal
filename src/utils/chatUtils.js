// chatUtils.js - Persistence & AWS Sync Layer for Trade Chat & Negotiations
import { syncChatMessageToAWS } from './awsSync.js';

const STORAGE_KEY = 'ps_chat_history';

// List of known mock IDs / seeded partner names from older versions — purge them on first load
const KNOWN_MOCK_IDS = ['rajan-1', 'senthil-1', 'jacob-1', 'murthy-1', 'murthy', 'demo-1', 'mock-1'];
const KNOWN_MOCK_NAME_RE = /\b(murthy agro|rajan|senthil|jacob|kaveri|kongu|meenakshi|lakshmi|sr traders|sample|demo|mock)\b/i;

/**
 * Purge any conversations whose IDs or partner/buyer names match the old mock seeds.
 * Called automatically via getConversations().
 */
function purgeMockConversations(convos) {
    if (!Array.isArray(convos)) return [];
    const clean = convos.filter(c => {
        if (!c || typeof c !== 'object') return false;
        if (KNOWN_MOCK_IDS.includes(String(c.id || '').toLowerCase())) return false;
        const label = `${c.partnerName || ''} ${c.buyerName || ''} ${c.sellerName || ''}`;
        if (KNOWN_MOCK_NAME_RE.test(label)) return false;
        return true;
    });
    if (clean.length !== convos.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    }
    return clean;
}

export const getConversations = () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
        return [];
    }
    try {
        const parsed = JSON.parse(stored);
        return purgeMockConversations(parsed);
    } catch {
        return [];
    }
};

export const getConversationById = (id) => {
    const convos = getConversations();
    const convo = convos.find(c => c.id === id);
    if (!convo) return null;

    // Merge AWS live messages if available
    try {
        const storeKey = 'ps_aws_chats_' + id;
        const awsMsgs = JSON.parse(localStorage.getItem(storeKey) || '[]');
        if (awsMsgs.length > 0) {
            const existingIds = new Set(convo.messages.map(m => m.id));
            const newAwsMsgs = awsMsgs.filter(m => !existingIds.has(m.id));
            if (newAwsMsgs.length > 0) {
                convo.messages = [...convo.messages, ...newAwsMsgs];
            }
        }
    } catch (err) {
        console.warn('Chat AWS merge warning:', err);
    }

    return convo;
};

export const getUnreadChatsCount = (role) => {
    const convos = getConversations();
    return convos.reduce((acc, c) => acc + (c[`${role}Unread`] || 0), 0);
};

export const markAsRead = (convoId, role) => {
    const convos = getConversations();
    const index = convos.findIndex(c => c.id === convoId);
    if (index !== -1) {
        if (role === 'seller') {
            convos[index].sellerUnread = 0;
            convos[index].unread = 0;
        } else {
            convos[index].buyerUnread = 0;
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(convos));
        window.dispatchEvent(new Event('ps:chatUpdate'));
    }
};

export const createConversation = (newConvo) => {
    const convos = getConversations();
    // Don't create duplicate conversations
    const existing = convos.find(c => c.id === newConvo.id);
    if (existing) return existing;
    if (!newConvo.messages) newConvo.messages = [];
    convos.unshift(newConvo);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(convos));
    window.dispatchEvent(new Event('ps:chatUpdate'));
    return newConvo;
};

export const saveMessage = (convoId, message) => {
    const convos = getConversations();
    const index = convos.findIndex(c => c.id === convoId);
    if (index !== -1) {
        convos[index].messages.push(message);
        convos[index].lastMessage = message.text || message.offerPrice || 'Trade negotiation message';
        convos[index].time = message.time || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

        if (message.from === 'buyer' || message.from === 'me') {
            convos[index].sellerUnread = (convos[index].sellerUnread || 0) + 1;
        } else if (message.from === 'seller') {
            convos[index].buyerUnread = (convos[index].buyerUnread || 0) + 1;
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(convos));
        window.dispatchEvent(new Event('ps:chatUpdate'));
    }

    // Live sync to AWS backend
    syncChatMessageToAWS(convoId, message);
};
