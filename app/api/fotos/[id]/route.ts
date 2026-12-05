import type { NextRequest } from 'next/server';
import { buscarFoto } from '@/lib/db';
import { ehGestor } from '@/lib/auth';

export async function GET(request: NextRequest, contexto: { params: Promise<{ id: string }> }) {
  const { id: idTxt } = await contexto.params;
  const id = Number(idTxt);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ erro: 'Foto não disponível.' }, { status: 404 });
  const foto = await buscarFoto(id);
  const gestor = foto && !foto.aprovada ? await ehGestor() : false;
  if (!foto || (!foto.aprovada && !gestor)) {
    return Response.json({ erro: 'Foto não disponível.' }, { status: 404 });
  }
  return new Response(new Uint8Array(foto.dados), {
    headers: {
      'Content-Type': foto.mime,
      'Cache-Control': foto.aprovada ? 'public, max-age=3600' : 'private, no-store',
    },
  });
}
