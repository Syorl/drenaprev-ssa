'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { CENTRO_MAPA } from '@/lib/demo';
import type { Cor } from '@/lib/tipos';

const CENTRO_CALCADA: [number, number] = [CENTRO_MAPA.lat, CENTRO_MAPA.lng];

const COR_HEX: Record<Cor, string> = {
  critico: '#dc2626',
  atencao: '#ea580c',
  controlado: '#16a34a',
  reparo: '#7c3aed',
};

export interface PontoMapaSeletor {
  id: number;
  nome: string;
  rua: string;
  lat: number;
  lng: number;
  cor?: Cor;
}

export interface MapaSeletorLocalProps {
  local: { lat: number; lng: number } | null;
  pontos?: PontoMapaSeletor[];
  pontoSelecionadoId?: number | null;
  modoBoca?: boolean;
  onSelecionar: (coords: { lat: number; lng: number }) => void;
  onSelecionarPonto?: (ponto: PontoMapaSeletor) => void;
}

const iconePino = L.divIcon({
  html: `<div style="width:28px;height:28px;border-radius:50%;background:#2563eb;border:4px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.45);"></div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function criarIconePontoSeletor(
  id: number,
  cor: Cor | undefined,
  selecionado: boolean
): L.DivIcon {
  const bg = selecionado ? '#2563eb' : cor ? COR_HEX[cor] : '#0f172a';
  const tamanho = selecionado ? 34 : 28;
  const borda = selecionado ? '3px solid #0f172a' : '2.5px solid #ffffff';
  const sombra = selecionado
    ? '0 0 0 3px #ffffff, 0 4px 12px rgba(0,0,0,0.5)'
    : '0 2px 6px rgba(0,0,0,0.4)';

  return L.divIcon({
    html: `<div style="width:${tamanho}px;height:${tamanho}px;border-radius:50%;background:${bg};border:${borda};box-shadow:${sombra};color:#ffffff;font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;font-family:monospace;">${id}</div>`,
    className: '',
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho / 2],
  });
}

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
  pontos,
}: {
  local: { lat: number; lng: number } | null;
  pontos: PontoMapaSeletor[];
}) {
  const map = useMap();
  const enquadrouRef = useRef(false);

  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    if (enquadrouRef.current || local || pontos.length === 0) return;
    enquadrouRef.current = true;
    const bounds = L.latLngBounds(
      pontos.map((p) => [p.lat, p.lng] as [number, number])
    );
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
  }, [map, local, pontos]);

  useEffect(() => {
    if (local) {
      map.setView([local.lat, local.lng], Math.max(map.getZoom(), 16));
    }
  }, [map, local]);
  return null;
}

export default function MapaSeletorLocalLeaflet({
  local,
  pontos = [],
  pontoSelecionadoId = null,
  modoBoca = true,
  onSelecionar,
  onSelecionarPonto,
}: MapaSeletorLocalProps) {
  return (
    <div
      style={{
        width: '100%',
        height: 320,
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
        <CentralizarSeMudar local={local} pontos={pontos} />

        {/* Pontos da Calçada visíveis e tocáveis */}
        {pontos.map((p) => {
          const selecionado = pontoSelecionadoId === p.id;
          return (
            <Marker
              key={`sel-${p.id}-${selecionado ? 'on' : 'off'}`}
              position={[p.lat, p.lng]}
              icon={criarIconePontoSeletor(p.id, p.cor, selecionado)}
              zIndexOffset={selecionado ? 900 : 300}
              eventHandlers={{
                click: (e) => {
                  L.DomEvent.stopPropagation(e);
                  if (modoBoca && onSelecionarPonto) {
                    onSelecionarPonto(p);
                  } else {
                    onSelecionar({ lat: p.lat, lng: p.lng });
                  }
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -14]}>
                <strong>{p.nome}</strong>
                <br />
                {p.rua}
              </Tooltip>
            </Marker>
          );
        })}

        {/* Pino avulso quando o usuário toca fora de um ponto cadastrado */}
        {local && pontoSelecionadoId === null && (
          <Marker
            position={[local.lat, local.lng]}
            icon={iconePino}
            zIndexOffset={1000}
          />
        )}
      </MapContainer>
    </div>
  );
}
