import { Suspense } from 'react';
import { FechamentoCampo } from '@/components/campo/FechamentoCampo';
import styles from '@/components/campo/FechamentoCampo.module.css';

export default function CampoPontoPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.page}>
          <main className={styles.container}>
            <section
              className={styles.card}
              aria-busy="true"
              aria-label="Carregando ponto de campo"
            >
              <div className={styles.esqueletoTitulo} />
              <div className={styles.esqueletoLinha} />
              <div className={styles.esqueletoBloco} />
            </section>
          </main>
        </div>
      }
    >
      <FechamentoCampo />
    </Suspense>
  );
}
