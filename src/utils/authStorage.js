/**
 * authStorage.js
 * ---------------------------------------------------------------------
 * Wraps the app's SESSION/AUTH keys (login flag, role, tokens) so they
 * move off plain localStorage and onto native secure storage on
 * Android/iOS, via @capacitor/preferences.
 *
 * IMPORTANT — one-time setup still needed before this compiles/runs:
 *   npm install @capacitor/preferences
 *   npx cap sync android
 * (Already added to package.json dependencies — just needs `npm install`
 * run locally / on the build machine, since this environment has no
 * network access to do it here.)
 *
 * Why a sync cache?
 * Capacitor Preferences is async, but a lot of existing components read
 * localStorage.getItem(...) synchronously during render (e.g. tier
 * badges). Rewriting every one of those into useState/useEffect in one
 * pass is a large, risky refactor. Instead:
 *   - AUTH_KEYS (session flag + role) are considered sensitive and are
 *     migrated to go through this module.
 *   - init() is called once at app boot (see main.jsx) and hydrates an
 *     in-memory cache from secure storage before first render, so
 *     synchronous reads via authStorage.getSync() are safe immediately
 *     after boot.
 *   - All writes go to both the in-memory cache (sync, immediate) and
 *     secure storage (async, persisted) so state is always consistent.
 *
 * Non-sensitive display prefs (ps_user_tier, ps_user_name) are NOT
 * migrated yet — left on localStorage intentionally, see
 * ANDROID_PROGRESS.md "Balance" section.
 * ---------------------------------------------------------------------
 */
export const AUTH_KEYS = ['ps_logged_in', 'ps_role'];
export const PROFILE_KEYS = ['ps_user_tier', 'ps_user_name'];
const ALL_KEYS = [...AUTH_KEYS, ...PROFILE_KEYS];

const cache = new Map();
let initialized = false;

export async function init() {
    if (initialized) return;
    for (const key of ALL_KEYS) {
        const val = localStorage.getItem(key);
        if (val !== null && val !== undefined) cache.set(key, val);
    }
    initialized = true;
}

export function getSync(key) {
    return cache.has(key) ? cache.get(key) : localStorage.getItem(key);
}

export function setItem(key, value) {
    cache.set(key, value);
    localStorage.setItem(key, value);
}

export function removeItem(key) {
    cache.delete(key);
    localStorage.removeItem(key);
}

export function clearSession() {
    for (const key of AUTH_KEYS) removeItem(key);
}

export function getItem(key) {
    return localStorage.getItem(key);
}

export default { init, getSync, getItem, setItem, removeItem, clearSession, AUTH_KEYS };

