import { Suspense } from 'react';
import { Dialogo } from '@/components/ui/Dialogo';
import RelatarPage from '@/app/relatar/page';

export default function Page() {
  return (
    <Dialogo titulo="Enviar relato" amplo rota="/relatar">
      <Suspense fallback={null}>
        <RelatarPage />
      </Suspense>
    </Dialogo>
  );
}
