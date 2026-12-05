'use client';

import dynamic from 'next/dynamic';
import type { MapaProps } from './MapaLeaflet';

const MapaLeafletDinamico = dynamic(() => import('./MapaLeaflet'), {
  ssr: false,
  loading: () => (
    <div className="mapa-container-wrap">
      <div className="mapa-placeholder">
        Carregando mapa da Calçada (Salvador)...
      </div>
    </div>
  ),
});

export function Mapa(props: MapaProps) {
  return <MapaLeafletDinamico {...props} />;
}
