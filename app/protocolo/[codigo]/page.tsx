import { Suspense } from 'react';
import { Protocolo } from '@/components/protocolo/Protocolo';
import styles from '@/app/relatar/superficie.module.css';

export default function ProtocoloPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.page}>
          <main className={styles.conteudo}>
            <div
              className={styles.card}
              aria-busy="true"
              aria-label="Carregando protocolo"
            >
              <div className={styles.esqueletoBloco} />
              <div className={styles.esqueletoLinha} />
              <div className={styles.esqueletoLinhaCurta} />
            </div>
          </main>
        </div>
      }
    >
      <Protocolo />
    </Suspense>
  );
}
