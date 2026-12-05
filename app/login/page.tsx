import { Suspense } from 'react';
import { EsqueletoLogin } from '@/components/auth/ConteudoLogin';
import { LoginServidor } from '@/components/auth/LoginServidor';

export default function LoginPage() {
  return (
    <Suspense fallback={<EsqueletoLogin />}>
      <LoginServidor />
    </Suspense>
  );
}
