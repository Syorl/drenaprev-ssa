import { connection } from 'next/server';
import { ehGestor } from '@/lib/auth';
import { distanciaM } from '@/lib/geo';
import { buscarPonto, fecharPonto } from './_db';

/** Raio em que a equipe de campo pode fechar o ponto sem ser gestora. */
const RAIO_M = 50;
const FOTO_MAX = 6 * 1024 * 1024;

function texto(form: FormData, chave: string): string {
  const valor = form.get(chave);
  return typeof valor === 'string' ? valor.trim() : '';
}

function numero(form: FormData, chave: string): number | null {
  const bruto = texto(form, chave);
  if (!bruto) return null;
  const n = Number(bruto);
  return Number.isFinite(n) ? n : null;
}

function mimeDaFoto(foto: File): string | null {
  if (foto.type.startsWith('image/')) return foto.type;
  const nome = foto.name.toLowerCase();
  if (nome.endsWith('.jpg') || nome.endsWith('.jpeg')) return 'image/jpeg';
  if (nome.endsWith('.png')) return 'image/png';
  if (nome.endsWith('.webp')) return 'image/webp';
  return null;
}

function erro(status: number, corpo: Record<string, unknown>) {
  return Response.json({ ok: false, ...corpo }, { status });
}

export async function POST(request: Request) {
  await connection();

  try {
    return await registrarFechamento(request);
  } catch {
    return erro(422, { erro: 'Não foi possível registrar o fechamento agora.' });
  }
}

async function registrarFechamento(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return erro(400, { erro: 'Envie o formulário com a foto do depois.' });
  }

  const pontoId = numero(form, 'ponto_id');
  const lat = numero(form, 'lat');
  const lng = numero(form, 'lng');
  const justificativaBruta = texto(form, 'justificativa');
  const foto = form.get('foto');

  if (pontoId === null || !Number.isInteger(pontoId) || pontoId <= 0) {
    return erro(400, { erro: 'Informe o ponto_id.' });
  }
  if (lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return erro(400, { erro: 'Informe a latitude e a longitude de onde você está.' });
  }
  if (!(foto instanceof File) || foto.size === 0) {
    return erro(400, { erro: 'Envie a foto do depois.' });
  }
  if (foto.size > FOTO_MAX) {
    return erro(400, { erro: 'A foto passa de 6 MB. Tire outra, mais leve.' });
  }
  const mime = mimeDaFoto(foto);
  if (!mime) {
    return erro(400, { erro: 'A foto precisa ser JPEG, PNG ou WebP.' });
  }
  if (justificativaBruta.length > 500) {
    return erro(400, { erro: 'A justificativa pode ter no máximo 500 caracteres.' });
  }

  let ponto;
  try {
    ponto = await buscarPonto(pontoId);
  } catch {
    // Falha de consulta fica em 4xx, com texto em português.
    return erro(422, { erro: 'Não foi possível consultar o ponto agora.' });
  }
  if (!ponto) {
    return erro(400, { codigo: 'PONTO_NAO_ENCONTRADO', erro: 'Ponto não encontrado.' });
  }

  const distancia = distanciaM({ lat, lng }, ponto);
  const justificativa = justificativaBruta.length > 0 ? justificativaBruta : null;
  if (distancia > RAIO_M) {
    if (!justificativa) {
      const mensagem = `Localização a ${Math.round(distancia)} m do ponto (limite de ${RAIO_M} m). Informe uma justificativa para concluir o fechamento.`;
      return erro(422, {
        codigo: 'DISTANCIA',
        erro: mensagem,
        mensagem,
        distanciaM: Math.round(distancia),
        limiteM: RAIO_M,
        exigeJustificativa: true,
      });
    }
    // Longe do ponto: só o gestor, e só com a justificativa já exigida acima.
    if (!(await ehGestor())) {
      const mensagem = 'Apenas um gestor autenticado pode concluir o fechamento quando não está no ponto.';
      return erro(403, { codigo: 'GESTOR', erro: mensagem, mensagem });
    }
  }

  const fechadaEm = new Date().toISOString();
  try {
    const gravado = await fecharPonto({
      pontoId,
      mime,
      dados: Buffer.from(await foto.arrayBuffer()),
      justificativa,
      aprovada: await ehGestor(),
      fechadaEm,
    });
    return Response.json({
      ok: true,
      pontoId,
      ultimaLimpeza: gravado.ultimaLimpeza,
      fechadoEm: gravado.ultimaLimpeza,
      distanciaM: Math.round(distancia),
    });
  } catch (erroGravar) {
    const semBanco = erroGravar instanceof Error && erroGravar.message === 'SEM_BANCO';
    return erro(422, {
      erro: semBanco
        ? 'Banco indisponível. O fechamento não foi gravado.'
        : 'Não foi possível gravar a foto do depois.',
    });
  }
}
