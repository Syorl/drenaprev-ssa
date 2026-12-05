import { cookies } from 'next/headers';
import { createHash } from 'node:crypto';

export const COOKIE_GESTOR = 'dp_gestor';

/** Valor do cookie: hash da senha, para não guardar a senha no navegador. */
export function tokenGestor(): string | null {
  const senha = process.env.GESTOR_SENHA;
  if (!senha) return null;
  return createHash('sha256').update(`drenaprev:${senha}`).digest('hex');
}

/** Use nas rotas da API que só o gestor pode chamar. */
export async function ehGestor(): Promise<boolean> {
  const esperado = tokenGestor();
  if (!esperado) return false;
  const jar = await cookies();
  return jar.get(COOKIE_GESTOR)?.value === esperado;
}
