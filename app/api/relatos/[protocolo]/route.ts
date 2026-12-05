import type { NextRequest } from 'next/server';
import { buscarRelatoPorProtocolo } from '@/lib/db';

export async function GET(_request: NextRequest, contexto: { params: Promise<{ protocolo: string }> }) {
  const { protocolo } = await contexto.params;
  const relato = await buscarRelatoPorProtocolo(decodeURIComponent(protocolo));
  if (!relato) return Response.json({ erro: 'Protocolo não encontrado.' }, { status: 404 });
  return Response.json({
    protocolo: relato.protocolo,
    tipo: relato.tipo,
    status: relato.status,
    criadoEm: relato.criadoEm,
    fotoAprovada: relato.fotoAprovada,
  });
}
