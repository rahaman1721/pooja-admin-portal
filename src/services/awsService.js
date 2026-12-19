import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { uploadData, getUrl } from 'aws-amplify/storage';
import outputs from '../../amplify_outputs.json';
import { syncChatMessageToAWS, fetchChatMessagesFromAWS, fetchAllGlobalChatsFromAWS } from '../utils/awsSync';
import { compressImage } from '../utils/imageCompressor';

// Configure AWS Amplify with live generated outputs
try {
  Amplify.configure(outputs);
} catch (e) {
  console.warn('Amplify configuration info:', e);
}

// Always generate a fresh client so it picks up the Cognito session after login
export const getAwsClient = () => {
  try {
    return generateClient();
  } catch (_e) {
    return generateClient({ authMode: 'identityPool' });
  }
};
const VALID_NOTIFICATION_TYPES = new Set(['trade', 'payment', 'inspection', 'system', 'alert']);
function normalizeNotificationType(rawType) {
  const lower = String(rawType || '').trim().toLowerCase();
  if (VALID_NOTIFICATION_TYPES.has(lower)) return lower;
  if (lower.includes('payment') || lower.includes('payout') || lower.includes('scan_credit') || lower.includes('recharge') || lower.includes('subscription')) {
    return 'payment';
  }
  if (lower.includes('dispute') || lower.includes('refund')) return 'alert';
  if (lower.includes('inspect') || lower.includes('scan')) return 'inspection';
  if (lower.includes('trade') || lower.includes('order') || lower.includes('offer')) return 'trade';
  return 'system';
}

// Keep awsClient for backward compat
export const awsClient = generateClient();

/**
 * AWS Live Data Service for Admin Panel & Mobile App
 */
export const awsService = {
  // ─── STORAGE (S3) ─────────────────────────────────────────────
  async uploadFileToS3(file, path) {
    let dataToUpload = file;

    // Perform image compression if input is an image File or Blob
    if (file && (file instanceof File || file instanceof Blob) && file.type && file.type.startsWith('image/')) {
      try {
        console.log(`[awsService] Original image size: ${(file.size / (1024 * 1024)).toFixed(2)} MB`);
        dataToUpload = await compressImage(file, 1920, 1920, 0.8);
        console.log(`[awsService] Compressed image size: ${(dataToUpload.size / (1024 * 1024)).toFixed(2)} MB`);
      } catch (compressionErr) {
        console.warn('[awsService] Image compression failed, falling back to original file:', compressionErr);
        dataToUpload = file;
      }
    }

    try {
      const result = await uploadData({
        path: path,
        data: dataToUpload,
        options: {
          accessLevel: 'guest' // Adjust based on your Auth requirements
        }
      }).result;
      return result;
    } catch (err) {
      console.error('Error uploading file to S3:', err);
      throw err;
    }
  },

  async getFileUrl(path) {
    if (!path) return null;
    if (typeof path === 'string' && /^(https?:|blob:|data:)/.test(path)) return path;
    try {
      const result = await getUrl({ path: String(path) });
      return result.url?.toString?.() || String(result.url);
    } catch (err) {
      console.error('Error getting file URL:', err);
      return null;
    }
  },

  // ─── USER PROFILES ───────────────────────────────────────────
  async fetchUsers() {
    const collectUsers = async (client) => {
      const all = [];
      let nextToken = null;
      do {
        const res = await client.models.UserProfile.list({
          limit: 500,
          ...(nextToken ? { nextToken } : {}),
        });
        if (res?.errors?.length) {
          throw new Error(res.errors.map(e => e.message).join('; '));
        }
        if (Array.isArray(res?.data)) all.push(...res.data);
        nextToken = res?.nextToken || null;
      } while (nextToken);
      return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    };

    try {
      return await collectUsers(getAwsClient());
    } catch (_err) {
      try {
        const guestClient = generateClient({ authMode: 'identityPool' });
        return await collectUsers(guestClient);
      } catch (guestErr) {
        console.error('Error fetching users from AWS (both authModes failed):', guestErr);
        return [];
      }
    }
  },

  async createUserProfile(user) {
    try {
      const client = getAwsClient();
      const response = await client.models.UserProfile.create(user);
      return response.data;
    } catch (err) {
      console.error('Error creating user profile:', err);
      throw err;
    }
  },

  async updateUserStatus(id, isVerified, isActive) {
    try {
      const response = await getAwsClient().models.UserProfile.update({
        id,
        isVerified,
        isActive,
      });
      return response.data;
    } catch (err) {
      console.error('Error updating user status:', err);
      throw err;
    }
  },

  async updateUserProfilePic(id, profilePicUrl) {
    try {
      const response = await getAwsClient().models.UserProfile.update({
        id,
        profilePicUrl,
      });
      return response.data;
    } catch (err) {
      console.error('Error updating user profile pic:', err);
      throw err;
    }
  },

  // ─── TRADES & NEGOTIATIONS ──────────────────────────────────
  async fetchTrades() {
    try {
      const all = [];
      let nextToken = null;
      do {
        const res = await getAwsClient().models.Trade.list({
          limit: 500,
          ...(nextToken ? { nextToken } : {}),
        });
        if (res?.errors?.length) {
          throw new Error(res.errors.map(e => e.message).join('; '));
        }
        if (Array.isArray(res?.data)) all.push(...res.data);
        nextToken = res?.nextToken || null;
      } while (nextToken);
      return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } catch (err) {
      console.error('Error fetching trades:', err);
      return [];
    }
  },

  async createTrade(tradeData) {
    try {
      const response = await getAwsClient().models.Trade.create(tradeData);
      return response.data;
    } catch (err) {
      console.error('Error creating trade:', err);
      throw err;
    }
  },

  async updateTradeStatus(id, status, extraFields = {}) {
    try {
      const response = await getAwsClient().models.Trade.update({ id, status, ...extraFields });
      return response.data;
    } catch (err) {
      console.error('Error updating trade status:', err);
      throw err;
    }
  },

  // ─── REAL-TIME GRAPHQL WEBSOCKET SUBSCRIPTIONS ───────────────
  subscribeToTrades(onData, onError) {
    try {
      return getAwsClient().models.Trade.observeQuery().subscribe({
        next: ({ items, isSynced }) => {
          onData(items || [], isSynced);
        },
        error: (err) => {
          console.warn('[awsService] Trade WebSocket subscription error:', err);
          onError?.(err);
        }
      });
    } catch (e) {
      console.warn('[awsService] Could not establish Trade WebSocket subscription:', e);
      onError?.(e);
      return { unsubscribe: () => {} };
    }
  },

  subscribeToEscrowPayments(onData, onError) {
    try {
      return getAwsClient().models.EscrowPayment.observeQuery().subscribe({
        next: ({ items, isSynced }) => {
          onData(items || [], isSynced);
        },
        error: (err) => {
          console.warn('[awsService] EscrowPayment WebSocket subscription error:', err);
          onError?.(err);
        }
      });
    } catch (e) {
      console.warn('[awsService] Could not establish EscrowPayment WebSocket subscription:', e);
      onError?.(e);
      return { unsubscribe: () => {} };
    }
  },

  subscribeToInspections(onData, onError) {
    try {
      return getAwsClient().models.Inspection.observeQuery().subscribe({
        next: ({ items, isSynced }) => {
          onData(items || [], isSynced);
        },
        error: (err) => {
          console.warn('[awsService] Inspection WebSocket subscription error:', err);
          onError?.(err);
        }
      });
    } catch (e) {
      console.warn('[awsService] Could not establish Inspection WebSocket subscription:', e);
      onError?.(e);
      return { unsubscribe: () => {} };
    }
  },

  // ─── LIVE CHAT & NEGOTIATION MONITORING FOR ADMIN & APP ───────
  async fetchLiveChatsForTrade(convoId) {
    return await fetchChatMessagesFromAWS(convoId);
  },

  async fetchAllLiveChats() {
    return await fetchAllGlobalChatsFromAWS();
  },

  async sendAdminChatMessage(convoId, messageText) {
    const adminMsg = {
      id: Date.now(),
      text: '[ADMIN]: ' + messageText,
      from: 'admin',
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      senderName: 'Admin Moderation',
      isAdminIntervention: true
    };
    await syncChatMessageToAWS(convoId, adminMsg);
    return adminMsg;
  },

  // ─── ESCROW PAYMENTS ──────────────────────────────────────────
  async createEscrowPayment(paymentData) {
    try {
      const response = await getAwsClient().models.EscrowPayment.create(paymentData);
      return response.data;
    } catch (err) {
      console.error('Error creating escrow payment:', err);
      throw err;
    }
  },

  async fetchEscrowPayments() {
    try {
      const all = [];
      let nextToken = null;
      do {
        const res = await getAwsClient().models.EscrowPayment.list({
          limit: 500,
          ...(nextToken ? { nextToken } : {}),
        });
        if (res?.errors?.length) throw new Error(res.errors.map(e => e.message).join('; '));
        if (Array.isArray(res?.data)) all.push(...res.data);
        nextToken = res?.nextToken || null;
      } while (nextToken);
      return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } catch (err) {
      console.error('Error fetching escrow payments:', err);
      return [];
    }
  },

  async updateEscrowStatus(id, status) {
    try {
      const response = await getAwsClient().models.EscrowPayment.update({
        id,
        status,
        releasedAt: status === 'released' ? new Date().toISOString() : null,
      });
      return response.data;
    } catch (err) {
      console.error('Error updating escrow status:', err);
      throw err;
    }
  },

  // ─── INSPECTION REPORTS ───────────────────────────────────────
  async fetchInspections() {
    const collectAll = async (client) => {
      const all = [];
      let nextToken = null;
      do {
        const res = await client.models.Inspection.list({
          limit: 500,
          ...(nextToken ? { nextToken } : {}),
        });
        if (res?.errors?.length) {
          throw new Error(res.errors.map(e => e.message).join('; '));
        }
        if (Array.isArray(res?.data)) all.push(...res.data);
        nextToken = res?.nextToken || null;
      } while (nextToken);
      return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    };

    try {
      return await collectAll(getAwsClient());
    } catch (_err) {
      try {
        const guestClient = generateClient({ authMode: 'identityPool' });
        return await collectAll(guestClient);
      } catch (guestErr) {
        console.error('Error fetching inspections (both authModes failed):', guestErr);
        return [];
      }
    }
  },

  async createInspection(inspectionData) {
    try {
      const response = await getAwsClient().models.Inspection.create(inspectionData);
      return response.data;
    } catch (err) {
      console.error('Error creating inspection:', err);
      throw err;
    }
  },

  // ─── SUPPORT TICKETS ──────────────────────────────────────────
  async fetchSupportTickets() {
    try {
      const all = [];
      let nextToken = null;
      do {
        const res = await getAwsClient().models.SupportTicket.list({
          limit: 500,
          ...(nextToken ? { nextToken } : {}),
        });
        if (res?.errors?.length) throw new Error(res.errors.map(e => e.message).join('; '));
        if (Array.isArray(res?.data)) all.push(...res.data);
        nextToken = res?.nextToken || null;
      } while (nextToken);
      return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } catch (err) {
      console.error('Error fetching support tickets:', err);
      return [];
    }
  },

  async createSupportTicket(ticketData) {
    try {
      const response = await getAwsClient().models.SupportTicket.create(ticketData);
      return response.data;
    } catch (err) {
      console.error('Error creating support ticket:', err);
      throw err;
    }
  },

  async updateSupportTicketStatus(id, status, adminResponse, refundAmount) {
    try {
      const response = await getAwsClient().models.SupportTicket.update({
        id,
        status,
        adminResponse,
        refundAmount,
        resolvedAt: status === 'closed' || status === 'resolved' ? new Date().toISOString() : null,
      });
      return response.data;
    } catch (err) {
      console.error('Error updating support ticket:', err);
      throw err;
    }
  },

  // ─── SHIPMENTS ────────────────────────────────────────────────
  async fetchShipments() {
    try {
      const response = await getAwsClient().models.Shipment.list();
      return response.data || [];
    } catch (err) {
      console.error('Error fetching shipments:', err);
      return [];
    }
  },

  async createShipment(shipmentData) {
    try {
      const response = await getAwsClient().models.Shipment.create(shipmentData);
      return response.data;
    } catch (err) {
      console.error('Error creating shipment:', err);
      throw err;
    }
  },

  async updateShipmentStatus(id, status, lat, lng) {
    try {
      const updateData = { id, status };
      if (lat !== undefined) updateData.currentLocationLat = lat;
      if (lng !== undefined) updateData.currentLocationLng = lng;
      
      const response = await getAwsClient().models.Shipment.update(updateData);
      return response.data;
    } catch (err) {
      console.error('Error updating shipment status:', err);
      throw err;
    }
  },

  // ─── NOTIFICATIONS (Activity / Audit Log) ─────────────────────
  async fetchNotifications() {
    try {
      const all = [];
      let nextToken = null;
      do {
        const res = await getAwsClient().models.Notification.list({
          limit: 500,
          ...(nextToken ? { nextToken } : {}),
        });
        if (res?.errors?.length) throw new Error(res.errors.map(e => e.message).join('; '));
        if (Array.isArray(res?.data)) all.push(...res.data);
        nextToken = res?.nextToken || null;
      } while (nextToken);
      return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } catch (err) {
      console.error('Error fetching notifications:', err);
      return [];
    }
  },

  async createNotification(notification) {
    try {
      const response = await getAwsClient().models.Notification.create({
        notificationId: notification.notificationId,
        userId:         notification.userId         || 'system',
        title:          notification.title          || 'System Event',
        message:        notification.message        || '',
        type:           normalizeNotificationType(notification.type),
        isRead:         notification.isRead         ?? false,
        relatedTradeId: notification.relatedTradeId || null,
        createdAt:      notification.createdAt      || new Date().toISOString(),
      });
      return response.data;
    } catch (err) {
      console.error('Error creating notification:', err);
      return null;
    }
  },
  // ─── USER MANAGEMENT (Approve / Block / Unblock) ─────────────
  async approveUser(id) {
    try {
      const response = await getAwsClient().models.UserProfile.update({ id, isVerified: true, isActive: true });
      return response.data;
    } catch (err) {
      console.error('Error approving user:', err);
      throw err;
    }
  },

  async rejectUser(id) {
    try {
      const response = await getAwsClient().models.UserProfile.update({ id, isVerified: false, isActive: false });
      return response.data;
    } catch (err) {
      console.error('Error rejecting user:', err);
      throw err;
    }
  },

  async blockUser(id) {
    try {
      const response = await getAwsClient().models.UserProfile.update({ id, isActive: false });
      return response.data;
    } catch (err) {
      console.error('Error blocking user:', err);
      throw err;
    }
  },

  async unblockUser(id) {
    try {
      const response = await getAwsClient().models.UserProfile.update({ id, isActive: true });
      return response.data;
    } catch (err) {
      console.error('Error unblocking user:', err);
      throw err;
    }
  },

  // ─── PERMANENT USER DELETION ─────────────────────────────────
  async deleteUserPermanently(userId) {
    try {
      // 1. Hard-delete the UserProfile from DynamoDB via Amplify
      await getAwsClient().models.UserProfile.delete({ id: userId });

      const collectAll = async (model) => {
        const rows = [];
        let nextToken = null;
        do {
          const res = await model.list({ limit: 500, ...(nextToken ? { nextToken } : {}) });
          if (Array.isArray(res?.data)) rows.push(...res.data);
          nextToken = res?.nextToken || null;
        } while (nextToken);
        return rows;
      };

      // 2. Cascade: remove all Trades belonging to this user
      try {
        const client = getAwsClient();
        const allTrades = await collectAll(client.models.Trade);
        const userTrades = allTrades.filter(
          t => t.buyerId === userId || t.sellerId === userId
        );
        await Promise.all(userTrades.map(t => client.models.Trade.delete({ id: t.id })));
      } catch (e) { console.warn('[deleteUser] Trade cascade error:', e); }

      // 3. Cascade: remove EscrowPayments
      try {
        const client = getAwsClient();
        const allEscrow = await collectAll(client.models.EscrowPayment);
        const userPayments = allEscrow.filter(
          p => p.buyerId === userId || p.sellerId === userId
        );
        await Promise.all(userPayments.map(p => client.models.EscrowPayment.delete({ id: p.id })));
      } catch (e) { console.warn('[deleteUser] EscrowPayment cascade error:', e); }

      // 4. Cascade: remove SupportTickets & Inspections raised by user
      try {
        const client = getAwsClient();
        const allTickets = await collectAll(client.models.SupportTicket);
        const userTickets = allTickets.filter(t => t.userId === userId);
        await Promise.all(userTickets.map(t => client.models.SupportTicket.delete({ id: t.id })));

        const allInspections = await collectAll(client.models.Inspection);
        const userInspections = allInspections.filter(i => i.buyerId === userId || i.inspectorId === userId);
        await Promise.all(userInspections.map(i => client.models.Inspection.delete({ id: i.id })));
      } catch (e) { console.warn('[deleteUser] SupportTicket/Inspection cascade error:', e); }

      // 5. Audit log entry
      await this.createNotification({
        notificationId: `DEL-${Date.now()}`,
        userId: 'admin',
        title: 'User Account Permanently Deleted',
        message: `UserProfile ${userId} and all associated records permanently removed by admin.`,
        type: 'system',
        isRead: true,
        createdAt: new Date().toISOString(),
      }).catch(() => {});

      return { success: true };
    } catch (err) {
      console.error('[awsService] deleteUserPermanently error:', err);
      throw err;
    }
  },

  // ─── DISPUTE RESOLUTION ──────────────────────────────────────
  async resolveDispute(tradeId, resolution, adminNote) {
    try {
      // resolution: 'refund_buyer' | 'release_seller'
      const newStatus = resolution === 'refund_buyer' ? 'cancelled' : 'completed';
      await getAwsClient().models.Trade.update({
        id: tradeId,
        status: newStatus,
        ...(adminNote ? { notes: adminNote } : {}),
      });
      await this.createNotification({
        notificationId: `DISPUTE-${Date.now()}`,
        userId: 'system',
        title: `Dispute Resolved — ${resolution === 'refund_buyer' ? 'Buyer Refunded' : 'Seller Paid'}`,
        message: `Trade #${tradeId} dispute resolved by admin. ${adminNote || ''}`,
        type: 'alert',
        isRead: false,
        relatedTradeId: tradeId,
        createdAt: new Date().toISOString(),
      });
      return { success: true, newStatus };
    } catch (err) {
      console.error('Error resolving dispute:', err);
      throw err;
    }
  },

  // ─── ESCROW REFUND ────────────────────────────────────────────
  async markEscrowRefunded(id, refundRef) {
    try {
      const response = await getAwsClient().models.EscrowPayment.update({
        id,
        status: 'refunded',
      });
      await this.createNotification({
        notificationId: `REFUND-${Date.now()}`,
        userId: 'admin',
        title: 'Escrow Refund Processed',
        message: `Escrow ${id} refunded (Ref: ${refundRef || 'PhonePe'})`,
        type: 'payment',
        isRead: true,
        createdAt: new Date().toISOString(),
      });
      return response.data;
    } catch (err) {
      console.error('Error marking refund:', err);
      throw err;
    }
  },

  // ─── SETTINGS ─────────────────────────────────────────────────
  async fetchSettings() {
    try {
      const client = getAwsClient();
      const all = [];
      let nextToken = null;
      do {
        const response = await client.models.Notification.list({
          limit: 500,
          ...(nextToken ? { nextToken } : {}),
        });
        if (Array.isArray(response?.data)) all.push(...response.data);
        nextToken = response?.nextToken || null;
      } while (nextToken);
      const matches = all.filter(
        n => String(n.notificationId || '').startsWith('SETTINGS-')
      );
      matches.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      const latest = matches[0];
      if (latest && latest.message) {
        return JSON.parse(latest.message);
      }
    } catch (err) {
      console.warn('Could not fetch settings from AWS:', err);
    }
    return null;
  },

  async saveSettings(settingsObj) {
    try {
      await this.createNotification({
        notificationId: `SETTINGS-${Date.now()}`,
        userId: 'admin',
        title: 'Admin Settings Updated',
        message: JSON.stringify(settingsObj),
        type: 'admin_settings',
        isRead: true,
        createdAt: new Date().toISOString(),
      });
      return { success: true };
    } catch (err) {
      console.error('Error saving settings to AWS:', err);
      throw err;
    }
  },

  // ─── PAYOUT RECORDING ─────────────────────────────────────────
  async recordPayout(sellerId, amount, payoutId) {
    try {
      await this.createNotification({
        notificationId: `PAYOUT-${Date.now()}`,
        userId: sellerId,
        title: 'Payout Processed',
        message: `Seller payout of ₹${amount.toLocaleString('en-IN')} initiated. Payout ID: ${payoutId}`,
        type: 'payout',
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      return { success: true };
    } catch (err) {
      console.error('Error recording payout:', err);
      throw err;
    }
  },

  // ─── FCM TOKEN ────────────────────────────────────────────────
  async saveFcmToken(userId, fcmToken) {
    try {
      await getAwsClient().models.UserProfile.update({ id: userId, fcmToken });
      return { success: true };
    } catch (err) {
      console.warn('FCM token save error:', err);
    }
  },
};
