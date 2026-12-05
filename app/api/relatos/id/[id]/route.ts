import { unstable_rethrow } from 'next/navigation';
import { falhaInterna, idInteiro, jsonErro } from '@/app/api/_lib/http';
import { ehGestor } from '@/lib/auth';
import { atualizarRelato, type StatusRelato } from '@/lib/db';

const STATUS: readonly StatusRelato[] = ['valido', 'invalidado'];

export async function PATCH(request: Request, contexto: { params: Promise<{ id: string }> }) {
  try {
    if (!(await ehGestor())) return jsonErro('Acesso só para o gestor.', 401);
  } catch (erro) {
    return falhaInterna(erro);
  }
  const { id: idTxt } = await contexto.params;
  const id = idInteiro(idTxt);
  if (id == null) return jsonErro('Relato inválido.', 400);

  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch (erro) {
    unstable_rethrow(erro);
    return jsonErro('JSON inválido.', 400);
  }
  if (typeof corpo !== 'object' || corpo == null || Array.isArray(corpo)) return jsonErro('JSON inválido.', 400);
  const dados = corpo as { status?: unknown; aprovarFoto?: unknown };
  const patch: { status?: StatusRelato; aprovarFoto?: boolean } = {};
  if (dados.status !== undefined) {
    if (typeof dados.status !== 'string' || !STATUS.includes(dados.status as StatusRelato)) {
      return jsonErro('Status inválido.', 400);
    }
    patch.status = dados.status as StatusRelato;
  }
  if (dados.aprovarFoto !== undefined) {
    if (typeof dados.aprovarFoto !== 'boolean') {
      return jsonErro('Informe aprovarFoto como verdadeiro ou falso.', 400);
    }
    patch.aprovarFoto = dados.aprovarFoto;
  }
  if (patch.status === undefined && patch.aprovarFoto === undefined) {
    return jsonErro('Informe o status ou a aprovação da foto.', 400);
  }

  try {
    const relato = await atualizarRelato(id, patch);
    if (!relato) return jsonErro('Relato não encontrado.', 404);
    return Response.json({
      id: relato.id,
      protocolo: relato.protocolo,
      tipo: relato.tipo,
      status: relato.status,
      criadoEm: relato.criadoEm,
      fotoAprovada: relato.fotoAprovada,
    });
  } catch (erro) {
    return falhaInterna(erro, 'Não foi possível atualizar o relato agora. Tente de novo.');
  }
}
