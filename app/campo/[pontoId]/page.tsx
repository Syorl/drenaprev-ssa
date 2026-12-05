import { Suspense } from 'react';
import { FechamentoCampo } from '@/components/campo/FechamentoCampo';

export default function CampoPontoPage() {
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
          Carregando ponto de campo...
        </div>
      }
    >
      <FechamentoCampo />
    </Suspense>
  );
}
