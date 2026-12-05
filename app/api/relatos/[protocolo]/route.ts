import type { NextRequest } from 'next/server';
import { falhaInterna, jsonErro } from '@/app/api/_lib/http';
import { buscarRelatoPorProtocolo } from '@/lib/db';

export async function GET(_request: NextRequest, contexto: { params: Promise<{ protocolo: string }> }) {
  const { protocolo: bruto } = await contexto.params;
  const protocolo = decodeURIComponent(bruto).trim();
  if (!protocolo || protocolo.length > 32) return jsonErro('Protocolo não encontrado.', 404);
  try {
    const relato = await buscarRelatoPorProtocolo(protocolo);
    if (!relato) return jsonErro('Protocolo não encontrado.', 404);
    return Response.json({
      protocolo: relato.protocolo,
      tipo: relato.tipo,
      status: relato.status,
      criadoEm: relato.criadoEm,
      fotoAprovada: relato.fotoAprovada,
    });
  } catch (erro) {
    return falhaInterna(erro);
  }
}
