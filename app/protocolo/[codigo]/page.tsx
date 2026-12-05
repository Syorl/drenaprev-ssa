import { Suspense } from 'react';
import { ConsultaProtocolo } from '@/components/ConsultaProtocolo';

export default function ProtocoloPage() {
  return (
    <Suspense
      fallback={
        <div className="cidadao-page">
          <main className="cidadao-container">
            <div className="cidadao-card">
              <p style={{ textAlign: 'center', fontWeight: 700 }}>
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
