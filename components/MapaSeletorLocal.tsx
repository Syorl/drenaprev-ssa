'use client';

import dynamic from 'next/dynamic';
import type {
  MapaSeletorLocalProps,
  PontoMapaSeletor,
} from './MapaSeletorLocalLeaflet';

export type { PontoMapaSeletor };

const MapaDinamico = dynamic(() => import('./MapaSeletorLocalLeaflet'), {
  ssr: false,
  loading: () => (
    <div
      className="mapa-seletor"
      style={{
        background: 'var(--marca-ceu-2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        color: 'var(--text-secondary)',
      }}
    >
      Carregando mapa da Calçada...
    </div>
  ),
});

export function MapaSeletorLocal(props: MapaSeletorLocalProps) {
  return <MapaDinamico {...props} />;
}
