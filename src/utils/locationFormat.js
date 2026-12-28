/**
 * locationFormat.js — Ensures raw GPS coordinates ("9.913°N, 78.114°E" or "lat,lng")
 * resolve cleanly to City, State labels rather than showing raw regional coordinates.
 */

const CACHE_KEY = 'ps_admin_geo_city_cache_v1';
const memCache = new Map();

const KNOWN_REGION_CENTERS = [
  { city: 'Madurai, Tamil Nadu', lat: 9.9252, lng: 78.1198 },
  { city: 'Pollachi, Tamil Nadu', lat: 10.6609, lng: 77.0048 },
  { city: 'Coimbatore, Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { city: 'Chennai, Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Erode, Tamil Nadu', lat: 11.3410, lng: 77.7172 },
  { city: 'Tiruppur, Tamil Nadu', lat: 11.1085, lng: 77.3411 },
  { city: 'Nagercoil, Tamil Nadu', lat: 8.1833, lng: 77.4119 },
  { city: 'Thanjavur, Tamil Nadu', lat: 10.7870, lng: 79.1378 },
  { city: 'Salem, Tamil Nadu', lat: 11.6643, lng: 78.1460 },
  { city: 'Tiruchirappalli, Tamil Nadu', lat: 10.7905, lng: 78.7047 },
  { city: 'Tiptur, Karnataka', lat: 13.2625, lng: 76.4786 },
  { city: 'Bengaluru, Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Kochi, Kerala', lat: 9.9312, lng: 76.2673 },
];

export function isCoordinateString(val) {
  const s = String(val || '').trim();
  if (!s) return false;
  return /°\s*[NSEW]/i.test(s) || /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(s);
}

export function parseCoordinatePair(val) {
  const raw = String(val || '').trim();
  const deg = raw.match(/([0-9.]+)\s*°\s*([NS])\s*,\s*([0-9.]+)\s*°\s*([EW])/i);
  if (deg) {
    const lat = parseFloat(deg[1]) * (deg[2].toUpperCase() === 'S' ? -1 : 1);
    const lng = parseFloat(deg[3]) * (deg[4].toUpperCase() === 'W' ? -1 : 1);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  const dec = raw.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (dec) {
    const lat = parseFloat(dec[1]);
    const lng = parseFloat(dec[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  return null;
}

function nearestKnownCity(lat, lng) {
  let best = null;
  let bestDist = Infinity;
  for (const r of KNOWN_REGION_CENTERS) {
    const d = Math.hypot(lat - r.lat, lng - r.lng);
    if (d < bestDist) {
      bestDist = d;
      best = r.city;
    }
  }
  // Within ~0.45 degrees (~50 km) provide immediate city name fallback while reverse-geocode runs
  return bestDist <= 0.45 ? best : 'Location Detected';
}

function loadDiskCache() {
  if (typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function saveDiskCache(key, cityLabel) {
  if (typeof localStorage === 'undefined' || !key || !cityLabel) return;
  try {
    const prev = loadDiskCache();
    prev[key] = cityLabel;
    localStorage.setItem(CACHE_KEY, JSON.stringify(prev));
  } catch {
    // ignore quota errors
  }
}

/**
 * Synchronous city-safe label for initial render (never prints raw lat/lng degrees).
 */
export function formatDisplayCity(rawLoc) {
  const s = String(rawLoc || '').trim();
  if (!s || /^location pending$/i.test(s)) return 'Location Pending';
  if (!isCoordinateString(s)) return s;

  const coords = parseCoordinatePair(s);
  if (!coords) return 'Location Detected';
  const cacheKey = `${coords[0].toFixed(3)},${coords[1].toFixed(3)}`;
  if (memCache.has(cacheKey)) return memCache.get(cacheKey);
  const disk = loadDiskCache();
  if (disk[cacheKey]) {
    memCache.set(cacheKey, disk[cacheKey]);
    return disk[cacheKey];
  }
  return nearestKnownCity(coords[0], coords[1]);
}

/**
 * Reverse-geocodes coordinate strings via Nominatim with persistent caching.
 */
export async function resolveCityNameAsync(rawLoc) {
  const s = String(rawLoc || '').trim();
  const coords = parseCoordinatePair(s);
  if (!coords) return s || 'Location Pending';

  const cacheKey = `${coords[0].toFixed(3)},${coords[1].toFixed(3)}`;
  if (memCache.has(cacheKey)) return memCache.get(cacheKey);
  const disk = loadDiskCache();
  if (disk[cacheKey]) {
    memCache.set(cacheKey, disk[cacheKey]);
    return disk[cacheKey];
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords[0]}&lon=${coords[1]}&zoom=14&addressdetails=1&accept-language=en`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const city = (addr.city || addr.town || addr.village || addr.municipality || addr.state_district || addr.county || '').trim();
      const state = (addr.state || addr.region || '').trim();
      const label = [city, state].filter(Boolean).join(', ');
      if (label) {
        memCache.set(cacheKey, label);
        saveDiskCache(cacheKey, label);
        return label;
      }
    }
  } catch {
    // fallback gracefully below
  }
  const fallback = nearestKnownCity(coords[0], coords[1]);
  memCache.set(cacheKey, fallback);
  return fallback;
}
