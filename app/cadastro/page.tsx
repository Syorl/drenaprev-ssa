import { Suspense } from 'react';
import {
  ConteudoCadastro,
  EsqueletoCadastro,
} from '@/components/auth/ConteudoCadastro';

export default function CadastroPage() {
  return (
    <Suspense fallback={<EsqueletoCadastro />}>
      <ConteudoCadastro />
    </Suspense>
  );
}
