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

// Pino do local marcado: cor da marca (água) com anel branco.
const iconePino = L.divIcon({
  html: `<div style="width:30px;height:30px;border-radius:50%;background:#0b6e99;border:4px solid #ffffff;box-shadow:0 0 0 2px #0b3a53,0 3px 10px rgba(0,0,0,0.45);"></div>`,
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

// Área de toque de 40 px em volta do círculo visível (dedo, não mouse).
const AREA_TOQUE = 40;

function criarIconePontoSeletor(
  id: number,
  cor: Cor | undefined,
  selecionado: boolean
): L.DivIcon {
  const bg = selecionado ? '#0b6e99' : cor ? COR_HEX[cor] : '#0b3a53';
  const tamanho = selecionado ? 36 : 30;
  const borda = selecionado ? '3px solid #0b3a53' : '2.5px solid #ffffff';
  const sombra = selecionado
    ? '0 0 0 3px #ffffff, 0 4px 12px rgba(0,0,0,0.5)'
    : '0 2px 6px rgba(0,0,0,0.4)';

  const area = Math.max(AREA_TOQUE, tamanho);
  return L.divIcon({
    html: `<div style="width:${area}px;height:${area}px;display:flex;align-items:center;justify-content:center;"><div style="width:${tamanho}px;height:${tamanho}px;border-radius:50%;background:${bg};border:${borda};box-shadow:${sombra};color:#ffffff;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;font-family:var(--font-numero),monospace;">${id}</div></div>`,
    className: '',
    iconSize: [area, area],
    iconAnchor: [area / 2, area / 2],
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
    <div className="mapa-seletor">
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
              <Tooltip direction="top" offset={[0, -20]}>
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
