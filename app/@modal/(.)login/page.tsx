import { Suspense } from 'react';
import { Dialogo } from '@/components/ui/Dialogo';
import LoginPage from '@/app/login/page';

export default function Page() {
  return (
    <Dialogo titulo="Acesso do gestor" rota="/login">
      <Suspense fallback={null}>
        <LoginPage />
      </Suspense>
    </Dialogo>
  );
}
