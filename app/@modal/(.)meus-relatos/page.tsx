import { Suspense } from 'react';
import { Dialogo } from '@/components/ui/Dialogo';
import MeusRelatosPage from '@/app/meus-relatos/page';

export default function Page() {
  return (
    <Dialogo titulo="Meus relatos" amplo rota="/meus-relatos">
      <Suspense fallback={null}>
        <MeusRelatosPage />
      </Suspense>
    </Dialogo>
  );
}
