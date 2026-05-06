import React, { useState, useEffect, useRef } from 'react';

const LocationPicker = ({ onLocationSelect, selectedLocation }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');

  const MAPS_KEY = process.env.REACT_APP_GOOGLE_MAPS_KEY;

  useEffect(() => {
    if (!MAPS_KEY || MAPS_KEY === 'your_google_maps_api_key') {
      setMapLoaded(false);
      return;
    }

    // Load Google Maps script
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&libraries=places`;
      script.async = true;
      script.onload = () => initMap();
      document.head.appendChild(script);
    } else {
      initMap();
    }
  }, []);

  const initMap = () => {
    if (!mapRef.current || mapInstanceRef.current) return;
    // Default center: Cairo
    const defaultCenter = { lat: 30.0444, lng: 31.2357 };
    const map = new window.google.maps.Map(mapRef.current, {
      center: defaultCenter,
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false,
    });

    mapInstanceRef.current = map;
    setMapLoaded(true);

    map.addListener('click', (e) => {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      placeMarker({ lat, lng }, map);
      onLocationSelect({ lat, lng });
    });

    // If location already selected, show marker
    if (selectedLocation) {
      placeMarker(selectedLocation, map);
      map.setCenter(selectedLocation);
    }
  };

  const placeMarker = (position, map) => {
    if (markerRef.current) markerRef.current.setMap(null);
    markerRef.current = new window.google.maps.Marker({
      position,
      map,
      animation: window.google.maps.Animation.DROP,
      title: 'موقع التوصيل',
    });
  };

  // Try to get user's GPS location
  const getMyLocation = () => {
    if (!navigator.geolocation) {
      alert('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onLocationSelect(location);
        setManualLat(location.lat.toFixed(6));
        setManualLng(location.lng.toFixed(6));
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setCenter(location);
          mapInstanceRef.current.setZoom(16);
          placeMarker(location, mapInstanceRef.current);
        }
      },
      () => alert('تعذر تحديد موقعك الحالي')
    );
  };

  const handleManualSubmit = () => {
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);
    if (isNaN(lat) || isNaN(lng)) { alert('إحداثيات غير صحيحة'); return; }
    onLocationSelect({ lat, lng });
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setCenter({ lat, lng });
      placeMarker({ lat, lng }, mapInstanceRef.current);
    }
  };

  // Fallback UI when no Google Maps key
  if (!MAPS_KEY || MAPS_KEY === 'your_google_maps_api_key') {
    return (
      <div className="border-2 border-dashed border-gray-300 rounded-xl p-5">
        <p className="text-sm text-gray-500 mb-3">
          📍 تحديد الموقع يدوياً (أضف Google Maps API Key في .env لتفعيل الخريطة)
        </p>
        <button type="button" onClick={getMyLocation}
          className="w-full mb-3 bg-blue-50 text-blue-700 border border-blue-200 py-2 rounded-lg text-sm font-medium hover:bg-blue-100 transition">
          📡 استخدام موقعي الحالي (GPS)
        </button>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">خط العرض (Lat)</label>
            <input type="number" step="any" value={manualLat} onChange={e => setManualLat(e.target.value)}
              placeholder="30.0444"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-400" />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">خط الطول (Lng)</label>
            <input type="number" step="any" value={manualLng} onChange={e => setManualLng(e.target.value)}
              placeholder="31.2357"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-400" />
          </div>
        </div>
        <button type="button" onClick={handleManualSubmit}
          className="w-full mt-2 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition">
          تأكيد الموقع
        </button>
        {selectedLocation && (
          <p className="mt-2 text-xs text-green-600 text-center">
            ✅ الموقع: {selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2 mb-2">
        <button type="button" onClick={getMyLocation}
          className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition">
          📡 موقعي الحالي
        </button>
        {selectedLocation && (
          <span className="text-xs text-green-600 flex items-center gap-1">
            ✅ {selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)}
          </span>
        )}
      </div>
      <div ref={mapRef} style={{ height: '240px', borderRadius: '12px', border: '1px solid #e5e7eb' }}
        className="w-full bg-gray-100">
        {!mapLoaded && (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-400 text-sm">جاري تحميل الخريطة...</p>
          </div>
        )}
      </div>
      <p className="text-xs text-gray-400 mt-1 text-center">اضغط على الخريطة لتحديد موقع التوصيل</p>
    </div>
  );
};

export default LocationPicker;
