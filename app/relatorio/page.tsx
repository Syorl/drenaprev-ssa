import { Suspense } from 'react';
import { RelatorioConteudo } from '@/components/relatorio/RelatorioConteudo';

export default function RelatorioPage() {
  return (
    <Suspense
      fallback={
        <div className="esqueleto-lista" aria-busy="true" aria-label="Preparando relatório">
          <div className="esqueleto esqueleto-linha" />
          <div className="esqueleto esqueleto-card" />
        </div>
      }
    >
      <RelatorioConteudo />
    </Suspense>
  );
}
