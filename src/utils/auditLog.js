/**
 * auditLog.js
 * ---------------------------------------------------------------------
 * Audit event logger — PRIMARY: DynamoDB Notification table (live).
 * FALLBACK: localStorage ('ps_audit_log') if DynamoDB write fails,
 * so audit events are NEVER silently lost.
 *
 * DynamoDB schema (Notification table):
 *   notificationId, userId, title, message, type, isRead,
 *   relatedTradeId, createdAt
 *
 * Audit event types mapped to Notification.type enum:
 *   payment        → 'payment'
 *   refund         → 'payment'
 *   escrow_release → 'payment'
 *   account_deletion → 'system'
 *   withdrawal     → 'payment'
 *   trade_*        → 'trade'
 *   inspection_*   → 'inspection'
 *   alert_*        → 'alert'
 *   *              → 'system'
 * ---------------------------------------------------------------------
 */

import { awsService } from '../services/awsService';

const LOCAL_KEY     = 'ps_audit_log';
const MAX_LOCAL     = 500;

/** @typedef {'payment'|'refund'|'account_deletion'|'withdrawal'|'escrow_release'|'trade'|'inspection'|'system'|'alert'} AuditEventType */

/** Map local audit type → DynamoDB Notification.type enum */
function mapType(type = '') {
  if (type.startsWith('trade'))       return 'trade';
  if (type.startsWith('inspection'))  return 'inspection';
  if (type.startsWith('alert'))       return 'alert';
  if (['payment', 'refund', 'escrow_release', 'withdrawal'].includes(type)) return 'payment';
  return 'system';
}

/** Persist to localStorage as fallback ring-buffer */
function persistLocal(entry) {
  try {
    const existing = readAll();
    existing.push(entry);
    const trimmed = existing.length > MAX_LOCAL
      ? existing.slice(existing.length - MAX_LOCAL)
      : existing;
    localStorage.setItem(LOCAL_KEY, JSON.stringify(trimmed));
  } catch (err) {
    console.error('[auditLog] localStorage fallback failed', err);
  }
}

/**
 * Log an audit event.
 * Writes to DynamoDB Notification table FIRST.
 * Falls back to localStorage if DynamoDB is unavailable.
 *
 * @param {AuditEventType} type
 * @param {object} details  - event-specific payload e.g. { amount, orderId }
 * @param {object} [actor]  - who performed it e.g. { role, userId }
 */
export async function logAuditEvent(type, details = {}, actor = {}) {
  const id = `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const now = new Date().toISOString();

  const entry = {
    id,
    type,
    details,
    actor,
    timestamp: now,
  };

  // Build human-readable title + message for Notification table
  const titleMap = {
    payment:          'Payment Processed',
    refund:           'Refund Initiated',
    escrow_release:   'Escrow Released',
    withdrawal:       'Withdrawal Requested',
    account_deletion: 'Account Deleted',
  };
  const title   = titleMap[type] || `Audit: ${type}`;
  const message = details.amount
    ? `₹${Number(details.amount).toLocaleString('en-IN')} — ${details.orderId || details.tradeId || ''} by ${actor.role || 'system'}`
    : JSON.stringify(details).slice(0, 200);

  // ── 1. Write to DynamoDB Notification table ──
  try {
    await awsService.createNotification({
      notificationId: id,
      userId:         actor.userId        || 'system',
      title,
      message,
      type:           mapType(type),
      isRead:         false,
      relatedTradeId: details.tradeId     || details.orderId || null,
      createdAt:      now,
    });
    console.info('[audit → DynamoDB]', type, details, actor);
  } catch (dbErr) {
    // ── 2. Fallback: write to localStorage if DynamoDB fails ──
    console.warn('[audit] DynamoDB write failed — falling back to localStorage', dbErr);
    persistLocal(entry);
  }

  // Always return the local entry shape (used by call sites)
  return entry;
}

/** Read all locally cached audit entries (localStorage fallback store) */
export function readAll() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  } catch {
    return [];
  }
}

/** Filter local entries by type */
export function readByType(type) {
  return readAll().filter(e => e.type === type);
}

/** Clear local fallback store */
export function clearAuditLog() {
  localStorage.removeItem(LOCAL_KEY);
}

export default { logAuditEvent, readAll, readByType, clearAuditLog };
