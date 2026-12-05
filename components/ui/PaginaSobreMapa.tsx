'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, type ReactNode } from 'react';
import styles from './PaginaSobreMapa.module.css';

const MapaEsmaecido = dynamic(() => import('./MapaEsmaecido'), {
  ssr: false,
});

export function PaginaSobreMapa({
  children,
  amplo = false,
}: {
  children: ReactNode;
  amplo?: boolean;
}) {
  const [mostrarMapa, setMostrarMapa] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 600px)');
    const aplicar = () => setMostrarMapa(mq.matches);
    aplicar();
    mq.addEventListener('change', aplicar);
    return () => mq.removeEventListener('change', aplicar);
  }, []);

  return (
    <div className={styles.palco}>
      {mostrarMapa && (
        <div className={styles.mapa} aria-hidden="true">
          <MapaEsmaecido />
        </div>
      )}
      <div className={amplo ? `${styles.painel} ${styles.amplo}` : styles.painel}>
        {children}
      </div>
      {mostrarMapa && (
        <p className={styles.credito}>
          <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
        </p>
      )}
    </div>
  );
}
