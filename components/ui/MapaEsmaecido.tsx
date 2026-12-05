'use client';

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer } from 'react-leaflet';
import { CENTRO_MAPA } from '@/lib/demo';

export default function MapaEsmaecido() {
  return (
    <MapContainer
      center={[CENTRO_MAPA.lat, CENTRO_MAPA.lng]}
      zoom={16}
      zoomControl={false}
      attributionControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
      style={{ width: '100%', height: '100%', background: '#eef3f6' }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    </MapContainer>
  );
}
