import { Suspense } from 'react';
import { RelatorioImprimivel } from '@/components/campo/RelatorioImprimivel';

export default function RelatorioPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
          }}
        >
          Preparando relatório imprimível...
        </div>
      }
    >
      <RelatorioImprimivel />
    </Suspense>
  );
}
