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
      style={{
        width: '100%',
        height: 320,
        borderRadius: 12,
        background: '#e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        color: '#334155',
      }}
    >
      Carregando mapa da Calçada...
    </div>
  ),
});

export function MapaSeletorLocal(props: MapaSeletorLocalProps) {
  return <MapaDinamico {...props} />;
}
