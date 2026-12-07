import { useState, useEffect, useRef, useCallback } from 'react';
import { MapPinOff, RefreshCw, Navigation } from 'lucide-react';

/**
 * Reusable Google Maps Component
 * Supports live admin geolocation with explicit permission-denied / unavailable UI
 * (no hardcoded fake coordinates when requireLiveLocation is true).
 */
export default function GoogleMap({
  lat = null,
  lng = null,
  zoom = 14,
  title = 'Admin Live Location',
  markers = [],
  apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  height = '280px',
  requireLiveLocation = false,
  onStatusChange,
  style = {},
}) {
  const mapRef = useRef(null);
  const [coords, setCoords] = useState(() =>
    !requireLiveLocation && lat != null && lng != null ? { lat, lng } : null
  );
  const [status, setStatus] = useState(() =>
    !requireLiveLocation && lat != null && lng != null ? 'ready' : 'loading'
  ); // 'loading' | 'ready' | 'denied' | 'unavailable'
  const [errorMsg, setErrorMsg] = useState('');

  const updateStatus = useCallback(
    (nextStatus) => {
      setStatus(nextStatus);
      onStatusChange?.(nextStatus);
    },
    [onStatusChange]
  );

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setCoords(null);
      setErrorMsg('Location is not supported by this browser.');
      updateStatus('unavailable');
      return;
    }

    updateStatus('loading');
    setErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        updateStatus('ready');
      },
      (err) => {
        if (!requireLiveLocation && lat != null && lng != null) {
          setCoords({ lat, lng });
          updateStatus('ready');
          return;
        }
        setCoords(null);
        if (err?.code === 1) {
          setErrorMsg('Location permission is blocked or denied. Please allow location access in your browser settings.');
          updateStatus('denied');
        } else if (err?.code === 3) {
          setErrorMsg('Location request timed out. Ensure GPS / location services are turned on.');
          updateStatus('unavailable');
        } else {
          setErrorMsg('Current device location is unavailable.');
          updateStatus('unavailable');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [lat, lng, requireLiveLocation, updateStatus]);

  useEffect(() => {
    if (requireLiveLocation || lat == null || lng == null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- triggers browser geolocation callback updates
      requestLocation();
    }
  }, [requireLiveLocation, lat, lng, requestLocation]);

  useEffect(() => {
    if (status !== 'ready' || !coords) return;
    if (apiKey && window.google && window.google.maps && mapRef.current) {
      const map = new window.google.maps.Map(mapRef.current, {
        center: coords,
        zoom,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }],
          },
        ],
      });

      new window.google.maps.Marker({
        position: coords,
        map,
        title,
        animation: window.google.maps.Animation.DROP,
      });

      markers.forEach((m) => {
        new window.google.maps.Marker({
          position: { lat: m.lat, lng: m.lng },
          map,
          title: m.title || '',
        });
      });
    }
  }, [status, coords, zoom, apiKey, title, markers]);

  if (status === 'loading') {
    return (
      <div
        className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] flex flex-col items-center justify-center gap-2 text-center px-6"
        style={{ height, ...style }}
      >
        <Navigation size={22} className="text-indigo-500 animate-pulse" />
        <p className="text-xs font-bold text-slate-700 dark:text-zinc-200">
          Fetching Admin Live Location...
        </p>
        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
          Allow browser location access when prompted.
        </p>
      </div>
    );
  }

  if (status === 'denied' || status === 'unavailable' || !coords) {
    return (
      <div
        className="w-full rounded-2xl border border-amber-200 dark:border-amber-500/20 bg-amber-50/60 dark:bg-amber-500/5 flex flex-col items-center justify-center gap-3 text-center px-6"
        style={{ height, ...style }}
      >
        <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <MapPinOff size={20} />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {status === 'denied' ? 'Location Permission Not Granted' : 'Location Unavailable'}
          </p>
          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 max-w-md">
            {errorMsg || 'Location is not available without browser permission.'}
          </p>
        </div>
        <button
          type="button"
          onClick={requestLocation}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity"
        >
          <RefreshCw size={13} /> Retry Location
        </button>
      </div>
    );
  }

  if (apiKey) {
    return (
      <div
        ref={mapRef}
        style={{
          width: '100%',
          height,
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
          border: '1px solid #E5E7EB',
          ...style,
        }}
      />
    );
  }

  const embedUrl = `https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=${zoom}&output=embed`;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid #E5E7EB',
        boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
        backgroundColor: '#18191c',
        ...style,
      }}
    >
      <iframe
        title={title}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        allowFullScreen
        src={embedUrl}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          background: 'rgba(17, 17, 17, 0.88)',
          backdropFilter: 'blur(6px)',
          padding: '5px 11px',
          borderRadius: 8,
          fontSize: 11,
          fontWeight: 700,
          color: '#F5F5F5',
          border: '1px solid rgba(255,255,255,0.12)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <span>📍</span>
        <span>{title}</span>
        <span style={{ color: '#9CA3AF', fontWeight: 500 }}>
          ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})
        </span>
      </div>
      <button
        type="button"
        onClick={requestLocation}
        title="Refresh live location"
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          background: 'rgba(17, 17, 17, 0.88)',
          color: '#F5F5F5',
          border: '1px solid rgba(255,255,255,0.16)',
          borderRadius: 8,
          padding: '6px 10px',
          fontSize: 11,
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          cursor: 'pointer',
        }}
      >
        <RefreshCw size={12} /> Refresh GPS
      </button>
    </div>
  );
}
