'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { CENTRO_MAPA } from '@/lib/demo';

const CENTRO_CALCADA: [number, number] = [CENTRO_MAPA.lat, CENTRO_MAPA.lng];

export interface MapaSeletorLocalProps {
  local: { lat: number; lng: number } | null;
  onSelecionar: (coords: { lat: number; lng: number }) => void;
}

const iconePino = L.divIcon({
  html: `<div style="width:28px;height:28px;border-radius:50%;background:#2563eb;border:4px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.45);"></div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function OuvinteClique({
  onSelecionar,
}: {
  onSelecionar: (coords: { lat: number; lng: number }) => void;
}) {
  useMapEvents({
    click(e) {
      onSelecionar({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

function CentralizarSeMudar({
  local,
}: {
  local: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (local) {
      map.setView([local.lat, local.lng], Math.max(map.getZoom(), 16));
    }
  }, [map, local]);
  return null;
}

export default function MapaSeletorLocalLeaflet({
  local,
  onSelecionar,
}: MapaSeletorLocalProps) {
  return (
    <div
      style={{
        width: '100%',
        height: 270,
        borderRadius: 12,
        overflow: 'hidden',
        border: '2px solid var(--border-color)',
      }}
    >
      <MapContainer
        center={local ? [local.lat, local.lng] : CENTRO_CALCADA}
        zoom={16}
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <OuvinteClique onSelecionar={onSelecionar} />
        <CentralizarSeMudar local={local} />
        {local && (
          <Marker position={[local.lat, local.lng]} icon={iconePino} />
        )}
      </MapContainer>
    </div>
  );
}
