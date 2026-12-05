import { unstable_rethrow } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { atualizarRelato, type StatusRelato } from '@/lib/db';

const STATUS: readonly StatusRelato[] = ['valido', 'invalidado'];

function gestor(request: NextRequest): boolean {
  const valor = request.cookies.get('dp_gestor')?.value;
  return Boolean(valor);
}

export async function PATCH(request: NextRequest, contexto: { params: Promise<{ id: string }> }) {
  if (!gestor(request)) return Response.json({ erro: 'Acesso só para o gestor.' }, { status: 401 });
  const { id: idTxt } = await contexto.params;
  const id = Number(idTxt);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ erro: 'Relato inválido.' }, { status: 400 });

  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch (erro) {
    unstable_rethrow(erro);
    return Response.json({ erro: 'JSON inválido.' }, { status: 400 });
  }
  if (typeof corpo !== 'object' || corpo == null) return Response.json({ erro: 'JSON inválido.' }, { status: 400 });
  const dados = corpo as { status?: unknown; aprovarFoto?: unknown };
  const patch: { status?: StatusRelato; aprovarFoto?: boolean } = {};
  if (dados.status !== undefined) {
    if (typeof dados.status !== 'string' || !STATUS.includes(dados.status as StatusRelato)) {
      return Response.json({ erro: 'Status inválido.' }, { status: 400 });
    }
    patch.status = dados.status as StatusRelato;
  }
  if (dados.aprovarFoto !== undefined) {
    if (typeof dados.aprovarFoto !== 'boolean') {
      return Response.json({ erro: 'Informe aprovarFoto como verdadeiro ou falso.' }, { status: 400 });
    }
    patch.aprovarFoto = dados.aprovarFoto;
  }
  if (patch.status === undefined && patch.aprovarFoto === undefined) {
    return Response.json({ erro: 'Informe o status ou a aprovação da foto.' }, { status: 400 });
  }

  const relato = await atualizarRelato(id, patch);
  if (!relato) return Response.json({ erro: 'Relato não encontrado.' }, { status: 404 });
  return Response.json({
    id: relato.id,
    protocolo: relato.protocolo,
    tipo: relato.tipo,
    status: relato.status,
    criadoEm: relato.criadoEm,
    fotoAprovada: relato.fotoAprovada,
  });
}
