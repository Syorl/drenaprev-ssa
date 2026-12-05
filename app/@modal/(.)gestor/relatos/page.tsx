import { Suspense } from 'react';
import { Dialogo } from '@/components/ui/Dialogo';
import GestorRelatosPage from '@/app/gestor/relatos/page';

export default function Page() {
  return (
    <Dialogo titulo="Triagem de relatos" amplo rota="/gestor/relatos">
      <Suspense fallback={null}>
        <GestorRelatosPage />
      </Suspense>
    </Dialogo>
  );
}
