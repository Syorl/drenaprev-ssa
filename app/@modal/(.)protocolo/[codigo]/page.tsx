import { Suspense } from 'react';
import { Dialogo } from '@/components/ui/Dialogo';
import ProtocoloPage from '@/app/protocolo/[codigo]/page';

export default function Page() {
  return (
    <Dialogo titulo="Protocolo" rota="/protocolo">
      <Suspense
        fallback={
          <p style={{ padding: 24, fontWeight: 700 }}>Carregando protocolo...</p>
        }
      >
        <ProtocoloPage />
      </Suspense>
    </Dialogo>
  );
}
