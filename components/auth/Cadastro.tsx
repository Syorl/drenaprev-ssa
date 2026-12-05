import { Suspense } from 'react';
import { ConteudoCadastro, EsqueletoCadastro } from './ConteudoCadastro';

export interface CadastroProps {
  /** Esconde a moldura e o cabeçalho da página quando aberto dentro de um diálogo. */
  emDialogo?: boolean;
}

export function Cadastro({ emDialogo = false }: CadastroProps) {
  return (
    <Suspense fallback={<EsqueletoCadastro emDialogo={emDialogo} />}>
      <ConteudoCadastro emDialogo={emDialogo} />
    </Suspense>
  );
}

export default Cadastro;
