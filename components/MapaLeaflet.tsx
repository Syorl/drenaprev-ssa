'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import type { Cor, PontoAvaliado, ResultadoRota } from '@/lib/tipos';
import { BASE, CENTRO_MAPA } from '@/lib/demo';

const CENTRO_CALCADA: [number, number] = [CENTRO_MAPA.lat, CENTRO_MAPA.lng];

const COR_HEX: Record<Cor, string> = {
  critico: '#dc2626',
  atencao: '#ea580c',
  controlado: '#16a34a',
  reparo: '#7c3aed',
};

const CORES_EQUIPE = ['#2563eb', '#0d9488', '#4f46e5'];

const SVG_WRENCH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;

const SVG_DROP = `<svg width="11" height="11" viewBox="0 0 24 24" fill="white"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;

export interface MapaProps {
  pontos: PontoAvaliado[];
  resultadoRota: ResultadoRota;
  pontoSelecionadoId: number | null;
  onSelecionarPonto: (id: number) => void;
  mostrarRotas: boolean;
}

function ControladorMapa({
  pontos,
  pontoSelecionado,
}: {
  pontos: PontoAvaliado[];
  pontoSelecionado: PontoAvaliado | undefined;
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
    if (enquadrouRef.current || pontos.length === 0) return;
    enquadrouRef.current = true;
    const bounds = L.latLngBounds(
      pontos.map((p) => [p.lat, p.lng] as [number, number])
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
  }, [map, pontos]);

  useEffect(() => {
    if (!pontoSelecionado) return;
    const zoomAtual = map.getZoom();
    map.flyTo([pontoSelecionado.lat, pontoSelecionado.lng], Math.max(zoomAtual, 16), {
      duration: 0.45,
    });
  }, [map, pontoSelecionado]);

  return null;
}

function criarIconePonto(
  cor: Cor,
  ordem: number | null,
  descoberto: boolean,
  verificar: boolean,
  selecionado: boolean
): L.DivIcon {
  const bg = COR_HEX[cor];
  const conteudo =
    cor === 'reparo'
      ? SVG_WRENCH
      : descoberto
        ? '!'
        : ordem !== null
          ? String(ordem)
          : '';

  const html = `
    <div class="dp-marker-wrap${selecionado ? ' selecionado' : ''}">
      ${descoberto ? '<span class="dp-marker-ring"></span>' : ''}
      <span class="dp-marker-circle" style="background:${bg}">${conteudo}</span>
      ${verificar ? `<span class="dp-marker-drop" title="Para verificação">${SVG_DROP}</span>` : ''}
    </div>
  `;

  return L.divIcon({
    html,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

const iconeBase = L.divIcon({
  html: '<div class="dp-marker-base">BASE</div>',
  className: '',
  iconSize: [48, 24],
  iconAnchor: [24, 12],
});

export default function MapaLeaflet({
  pontos,
  resultadoRota,
  pontoSelecionadoId,
  onSelecionarPonto,
  mostrarRotas,
}: MapaProps) {
  const mapaPontos = useMemo(
    () => new Map(pontos.map((p) => [p.id, p])),
    [pontos]
  );

  const descobertosSet = useMemo(
    () => new Set(resultadoRota.descobertos),
    [resultadoRota.descobertos]
  );

  const ordemPorPonto = useMemo(() => {
    const map = new Map<number, { equipe: number; ordem: number }>();
    for (const r of resultadoRota.rotas) {
      for (const item of r.itens) {
        map.set(item.pontoId, { equipe: r.equipe, ordem: item.ordem });
      }
    }
    return map;
  }, [resultadoRota.rotas]);

  const pontoSelecionado = pontoSelecionadoId
    ? mapaPontos.get(pontoSelecionadoId)
    : undefined;

  return (
    <div className="mapa-container-wrap">
      <MapContainer
        center={CENTRO_CALCADA}
        zoom={16}
        scrollWheelZoom
        className="mapa-leaflet-root"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ControladorMapa pontos={pontos} pontoSelecionado={pontoSelecionado} />

        {/* Polylines das rotas por equipe */}
        {mostrarRotas &&
          resultadoRota.rotas.map((rota) => {
            if (rota.itens.length === 0) return null;
            const coords: [number, number][] = [
              [BASE.lat, BASE.lng],
            ];
            for (const item of rota.itens) {
              const p = mapaPontos.get(item.pontoId);
              if (p) coords.push([p.lat, p.lng]);
            }
            const corLinha =
              CORES_EQUIPE[(rota.equipe - 1) % CORES_EQUIPE.length];
            return (
              <Polyline
                key={`rota-${rota.equipe}`}
                positions={coords}
                pathOptions={{
                  color: corLinha,
                  weight: 5,
                  opacity: 0.85,
                  dashArray: rota.equipe === 1 ? undefined : '10 6',
                }}
              />
            );
          })}

        {/* Marcador da Base */}
        <Marker
          position={[BASE.lat, BASE.lng]}
          icon={iconeBase}
          zIndexOffset={400}
        >
          <Tooltip direction="top" offset={[0, -10]}>
            <strong>Base da equipe — Calçada</strong>
            <br />
            Ponto de partida das rotas preventivas
          </Tooltip>
        </Marker>

        {/* Marcadores dos 40 pontos */}
        {pontos.map((p) => {
          const aloc = ordemPorPonto.get(p.id);
          const descoberto = descobertosSet.has(p.id);
          const selecionado = pontoSelecionadoId === p.id;

          const icone = criarIconePonto(
            p.avaliacao.cor,
            aloc ? aloc.ordem : null,
            descoberto,
            p.verificar,
            selecionado
          );

          return (
            <Marker
              key={`${p.id}-${p.avaliacao.cor}-${aloc?.ordem ?? 'n'}-${descoberto ? 'd' : 'c'}-${p.verificar ? 'v' : 'x'}-${selecionado ? 's' : 'u'}`}
              position={[p.lat, p.lng]}
              icon={icone}
              zIndexOffset={selecionado ? 1000 : descoberto ? 700 : 300}
              eventHandlers={{
                click: () => onSelecionarPonto(p.id),
              }}
            >
              <Tooltip direction="top" offset={[0, -14]}>
                <div style={{ fontSize: '0.84rem', lineHeight: 1.35 }}>
                  <strong>{p.nome}</strong>
                  <br />
                  {p.rua}
                  <br />
                  Nota: <strong>{p.avaliacao.nota}</strong>
                  {aloc ? ` · Equipe ${aloc.equipe} (#${aloc.ordem})` : ''}
                  {descoberto ? ' · ⚠ DESCOBERTO' : ''}
                  {p.verificar ? ' · 💧 Verificar' : ''}
                </div>
              </Tooltip>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Legenda fixa legível em projetor */}
      <div
        className={`mapa-legenda${
          pontoSelecionadoId !== null ? ' com-painel-aberto' : ''
        }`}
        aria-label="Legenda do mapa"
      >
        <span className="legenda-item">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-critico)' }}
          />
          Crítico
        </span>
        <span className="legenda-item">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-atencao)' }}
          />
          Atenção
        </span>
        <span className="legenda-item">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-controlado)' }}
          />
          Controlado
        </span>
        <span className="legenda-item">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-reparo)' }}
          />
          Reparo estrutural
        </span>
        <span className="legenda-item">
          <span
            className="pill-dot"
            style={{
              background: 'var(--cor-critico)',
              boxShadow: '0 0 0 3px rgba(220,38,38,0.35)',
            }}
          />
          Descoberto (!)
        </span>
        <span className="legenda-item">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-verificar)' }}
          />
          Verificar (rua alagada ≤100m)
        </span>
      </div>
    </div>
  );
}
