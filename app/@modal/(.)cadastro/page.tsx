import { Suspense } from 'react';
import { Dialogo } from '@/components/ui/Dialogo';
import CadastroPage from '@/app/cadastro/page';

export default function Page() {
  return (
    <Dialogo titulo="Cadastro" rota="/cadastro">
      <Suspense fallback={null}>
        <CadastroPage />
      </Suspense>
    </Dialogo>
  );
}
