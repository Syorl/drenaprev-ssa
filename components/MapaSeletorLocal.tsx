'use client';

import dynamic from 'next/dynamic';
import type {
  MapaSeletorLocalProps,
  PontoMapaSeletor,
} from './MapaSeletorLocalLeaflet';
import styles from './MapaSeletorLocal.module.css';

export type { PontoMapaSeletor };

const MapaDinamico = dynamic(() => import('./MapaSeletorLocalLeaflet'), {
  ssr: false,
  loading: () => (
    <div
      className={`${styles.mapa} ${styles.esqueleto}`}
      role="status"
      aria-label="Carregando mapa da Calçada..."
    />
  ),
});

export function MapaSeletorLocal(props: MapaSeletorLocalProps) {
  return <MapaDinamico {...props} />;
}
