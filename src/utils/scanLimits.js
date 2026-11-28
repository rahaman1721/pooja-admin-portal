/**
 * scanLimits.js — Central scan quota manager
 *
 * Limits:
 *   guest   → 20 total lifetime (never resets)
 *   buyer   → 50 per calendar month (auto-resets on new month)
 *   seller  → 50 per calendar month (auto-resets on new month)
 *   premium → unlimited
 *   admin   → unlimited
 */

const GUEST_LIMIT   = 20;
const MONTHLY_LIMIT = 50;

/** Returns "YYYY-MM" string for the current month */
function currentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Read scan usage for a given role.
 * Returns { used, limit, remaining, isLocked, isUnlimited, month }
 */
export function getScanUsage(role = 'guest') {
    if (role === 'premium' || role === 'admin') {
        return { used: 0, limit: Infinity, remaining: Infinity, isLocked: false, isUnlimited: true, month: null };
    }

    if (role === 'guest') {
        const used = parseInt(localStorage.getItem('ps_guest_scan_count') || '0', 10);
        const remaining = Math.max(0, GUEST_LIMIT - used);
        return { used, limit: GUEST_LIMIT, remaining, isLocked: remaining === 0, isUnlimited: false, month: null };
    }

    // buyer / seller — monthly quota
    const key       = `ps_monthly_scans_${role}`;
    const stored    = JSON.parse(localStorage.getItem(key) || '{}');
    const thisMonth = currentMonth();

    // Auto-reset if stored month differs from current
    if (stored.month !== thisMonth) {
        const fresh = { month: thisMonth, used: 0 };
        localStorage.setItem(key, JSON.stringify(fresh));
        return { used: 0, limit: MONTHLY_LIMIT, remaining: MONTHLY_LIMIT, isLocked: false, isUnlimited: false, month: thisMonth };
    }

    const used      = stored.used || 0;
    const remaining = Math.max(0, MONTHLY_LIMIT - used);
    return { used, limit: MONTHLY_LIMIT, remaining, isLocked: remaining === 0, isUnlimited: false, month: thisMonth };
}

/**
 * Increment scan count by 1 for the given role.
 * Call this AFTER a scan completes successfully.
 */
export function incrementScanCount(role = 'guest') {
    if (role === 'premium' || role === 'admin') return; // unlimited — nothing to track

    if (role === 'guest') {
        const used = parseInt(localStorage.getItem('ps_guest_scan_count') || '0', 10);
        localStorage.setItem('ps_guest_scan_count', String(used + 1));
        return;
    }

    // buyer / seller monthly
    const key    = `ps_monthly_scans_${role}`;
    const stored = JSON.parse(localStorage.getItem(key) || '{}');
    const thisMonth = currentMonth();
    const base   = stored.month === thisMonth ? (stored.used || 0) : 0;
    localStorage.setItem(key, JSON.stringify({ month: thisMonth, used: base + 1 }));
}

/**
 * Returns a human-readable label for the reset cadence.
 */
export function resetLabel(role = 'guest') {
    if (role === 'guest') return 'lifetime';
    if (role === 'premium' || role === 'admin') return 'unlimited';
    return 'monthly';
}
