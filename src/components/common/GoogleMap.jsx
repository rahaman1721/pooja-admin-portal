import React, { useEffect, useRef } from 'react';

/**
 * Reusable Google Maps Component
 * @param {number} lat - Latitude (default: Pollachi, Tamil Nadu - 10.6609)
 * @param {number} lng - Longitude (default: 77.0048)
 * @param {number} zoom - Zoom level (default: 12)
 * @param {string} title - Location Title
 * @param {Array} markers - List of custom markers [{ lat, lng, title }]
 * @param {string} apiKey - Optional Google Maps API Key
 * @param {string} height - Container height
 */
export default function GoogleMap({
  lat = 10.6609,
  lng = 77.0048,
  zoom = 12,
  title = "Pooja Coconut Farm - Pollachi",
  markers = [],
  apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
  height = "240px",
  style = {}
}) {
  const mapRef = useRef(null);
  const [currentCoords, setCurrentCoords] = React.useState({ lat, lng });
  const [locationTitle, setLocationTitle] = React.useState(title);

  // Try to acquire live device/admin location if permitted
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
          setLocationTitle("Admin Live Location");
        },
        () => {
          // fallback to props
          setCurrentCoords({ lat, lng });
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, [lat, lng]);

  const activeLat = currentCoords.lat;
  const activeLng = currentCoords.lng;

  useEffect(() => {
    // If Google Maps JS API script is loaded with key
    if (apiKey && window.google && window.google.maps && mapRef.current) {
      const map = new window.google.maps.Map(mapRef.current, {
        center: { lat: activeLat, lng: activeLng },
        zoom: zoom,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }]
          }
        ]
      });

      // Default marker
      new window.google.maps.Marker({
        position: { lat: activeLat, lng: activeLng },
        map: map,
        title: locationTitle,
        animation: window.google.maps.Animation.DROP
      });

      // Additional markers
      markers.forEach(m => {
        new window.google.maps.Marker({
          position: { lat: m.lat, lng: m.lng },
          map: map,
          title: m.title || ""
        });
      });
    }
  }, [activeLat, activeLng, zoom, apiKey, locationTitle, markers]);

  // If Google Maps API key is provided, use JS API container
  if (apiKey) {
    return (
      <div 
        ref={mapRef} 
        style={{ 
          width: '100%', 
          height: height, 
          borderRadius: 16, 
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
          border: '1px solid #E5E7EB',
          ...style 
        }} 
      />
    );
  }

  // High-performance Embed fallback (Works 100% free without API key setup!)
  const embedUrl = `https://maps.google.com/maps?q=${activeLat},${activeLng}&z=${zoom}&output=embed`;

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: height,
      borderRadius: 16,
      overflow: 'hidden',
      border: '1px solid #E5E7EB',
      boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
      backgroundColor: '#E5E7EB',
      ...style
    }}>
      <iframe
        title={title}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        allowFullScreen
        src={embedUrl}
      />
      <div style={{
        position: 'absolute',
        bottom: 8,
        left: 8,
        background: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(4px)',
        padding: '4px 10px',
        borderRadius: 8,
        fontSize: 11,
        fontWeight: 700,
        color: '#1F2937',
        boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
        display: 'flex',
        alignItems: 'center',
        gap: 4
      }}>
        <span>📍</span> {title}
      </div>
    </div>
  );
}
