import { Suspense } from 'react';
import { EsqueletoLogin } from './ConteudoLogin';
import { LoginServidor } from './LoginServidor';

export interface LoginProps {
  /** Esconde a moldura e o cabeçalho da página quando aberto dentro de um diálogo. */
  emDialogo?: boolean;
}

export function Login({ emDialogo = false }: LoginProps) {
  return (
    <Suspense fallback={<EsqueletoLogin emDialogo={emDialogo} />}>
      <LoginServidor emDialogo={emDialogo} />
    </Suspense>
  );
}

export default Login;
