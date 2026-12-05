import { Suspense } from 'react';
import { ConsultaProtocolo } from '@/components/ConsultaProtocolo';
import styles from '@/app/relatar/superficie.module.css';

export default function ProtocoloPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.page}>
          <main className={styles.conteudo}>
            <div className={styles.card}>
              <p className={styles.texto} style={{ textAlign: 'center' }}>
                Carregando protocolo...
              </p>
            </div>
          </main>
        </div>
      }
    >
      <ConsultaProtocolo />
    </Suspense>
  );
}
