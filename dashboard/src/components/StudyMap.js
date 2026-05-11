'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for Leaflet default icon issues in Next.js
const fixLeafletIcon = () => {
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
};

// Component to handle map centering and bounds
function MapBounds({ locations }) {
  const map = useMap();

  useEffect(() => {
    if (locations && locations.length > 0) {
      const validLocs = locations.filter(loc => loc.lat && loc.lon);
      if (validLocs.length > 0) {
        const bounds = L.latLngBounds(validLocs.map(loc => [loc.lat, loc.lon]));
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
      }
    }
  }, [locations, map]);

  return null;
}

export default function StudyMap({ locations }) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    fixLeafletIcon();
  }, []);

  if (!isClient) return <div className="h-[250px] sm:h-[400px] w-full bg-muted animate-pulse rounded-2xl" />;

  const validLocations = locations?.filter(loc => loc.lat && loc.lon) || [];

  if (validLocations.length === 0) {
    return (
      <div className="h-[250px] sm:h-[400px] w-full flex flex-col items-center justify-center bg-muted/30 border-2 border-dashed border-border rounded-2xl">
        <p className="text-muted-foreground">No geographic data available for these locations.</p>
      </div>
    );
  }

  return (
    <div className="h-[300px] sm:h-[500px] w-full rounded-2xl overflow-hidden border border-border shadow-inner relative z-0">
      <MapContainer 
        center={[20, 0]} 
        zoom={2} 
        scrollWheelZoom={false} 
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {validLocations.map((loc, idx) => (
          <Marker key={idx} position={[loc.lat, loc.lon]}>
            <Popup>
              <div className="p-1">
                <p className="font-bold text-sm mb-1">{loc.facility}</p>
                <p className="text-xs text-muted-foreground">
                  {loc.city}, {loc.state && `${loc.state}, `}{loc.country}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
        <MapBounds locations={validLocations} />
      </MapContainer>
    </div>
  );
}
