import { cookies } from 'next/headers';
import { COOKIE_GESTOR, ehGestor, tokenGestor } from '@/lib/auth';

export async function POST(req: Request) {
  const { senha } = (await req.json().catch(() => ({}))) as { senha?: string };
  const esperado = tokenGestor();
  if (!esperado || !senha || senha !== process.env.GESTOR_SENHA) {
    return Response.json({ ok: false, erro: 'Senha incorreta' }, { status: 401 });
  }
  const jar = await cookies();
  jar.set(COOKIE_GESTOR, esperado, { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 60 * 60 * 12 });
  return Response.json({ ok: true });
}

export async function DELETE() {
  const jar = await cookies();
  jar.delete(COOKIE_GESTOR);
  return Response.json({ ok: true });
}

export async function GET() {
  return Response.json({ gestor: await ehGestor() });
}
