import React, { useState } from 'react';

const MapPicker = ({ onLocationSelect, initialLocation }) => {
  const [selected, setSelected] = useState(initialLocation || null);
  const [mapMode, setMapMode] = useState('placeholder');
  const [manualLat, setManualLat] = useState(initialLocation?.lat || 30.0444);
  const [manualLng, setManualLng] = useState(initialLocation?.lng || 31.2357);

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelected(loc);
        setManualLat(loc.lat);
        setManualLng(loc.lng);
        onLocationSelect(loc);
      },
      () => setMapMode('manual')
    );
  };

  const confirmManual = () => {
    const loc = { lat: parseFloat(manualLat), lng: parseFloat(manualLng) };
    setSelected(loc);
    onLocationSelect(loc);
  };

  const openGoogleMaps = () => {
    if (selected) window.open(`https://maps.google.com/?q=${selected.lat},${selected.lng}`, '_blank');
  };

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <div
        className="bg-blue-50 h-44 flex flex-col items-center justify-center relative cursor-pointer"
        style={{
          backgroundImage: 'linear-gradient(rgba(59,130,246,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.05) 1px, transparent 1px)',
          backgroundSize: '30px 30px'
        }}
      >
        {selected ? (
          <div className="text-center" onClick={openGoogleMaps}>
            <div className="text-4xl mb-1">📍</div>
            <div className="text-blue-700 font-bold text-sm">{selected.lat.toFixed ? selected.lat.toFixed(5) : selected.lat}, {selected.lng.toFixed ? selected.lng.toFixed(5) : selected.lng}</div>
            <div className="text-xs text-blue-500 mt-1">اضغط لفتح خريطة Google</div>
          </div>
        ) : (
          <div className="text-center text-gray-400">
            <div className="text-4xl mb-2">🗺️</div>
            <div className="text-sm">لم يتم تحديد موقع بعد</div>
          </div>
        )}
      </div>
      <div className="p-3 bg-white space-y-2">
        <button type="button" onClick={detectLocation}
          className="w-full bg-blue-50 text-blue-700 border border-blue-200 rounded-lg py-2 text-sm font-medium hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
        >📡 تحديد موقعي تلقائياً</button>
        <button type="button" onClick={() => setMapMode(mapMode === 'manual' ? 'placeholder' : 'manual')}
          className="w-full bg-gray-50 text-gray-600 border border-gray-200 rounded-lg py-2 text-sm hover:bg-gray-100 transition-colors"
        >✏️ إدخال الإحداثيات يدوياً</button>
        {mapMode === 'manual' && (
          <div className="flex gap-2">
            <input type="number" step="0.0001" value={manualLat}
              onChange={e => setManualLat(e.target.value)} placeholder="خط العرض (lat)"
              className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
            />
            <input type="number" step="0.0001" value={manualLng}
              onChange={e => setManualLng(e.target.value)} placeholder="خط الطول (lng)"
              className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
            />
            <button type="button" onClick={confirmManual}
              className="bg-orange-500 text-white rounded-lg px-3 py-1.5 text-sm hover:bg-orange-600"
            >تأكيد</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapPicker;
