import { connection } from 'next/server';
import { CPF_DEMO_GESTOR, formatarCpf } from '@/lib/cpf';
import { ConteudoLogin } from './ConteudoLogin';

export async function LoginServidor({ emDialogo = false }: { emDialogo?: boolean }) {
  await connection();
  const demoMode = process.env.DEMO_MODE === '1';
  const cpfDemoGestor = formatarCpf(
    process.env.DEMO_GESTOR_CPF || CPF_DEMO_GESTOR,
  );

  return (
    <ConteudoLogin
      demoMode={demoMode}
      cpfDemoGestor={cpfDemoGestor}
      emDialogo={emDialogo}
    />
  );
}
