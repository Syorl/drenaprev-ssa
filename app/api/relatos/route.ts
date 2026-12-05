import { randomBytes } from 'node:crypto';
import { io } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { falhaInterna, idInteiro, jsonErro } from '@/app/api/_lib/http';
import { ehGestor } from '@/lib/auth';
import {
  criarRelato,
  dispositivoJaConfirmou,
  inicioDoDiaBahia,
  listarPontos,
  listarRelatosRecentes,
  type TipoRelato,
} from '@/lib/db';
import { proximos } from '@/lib/geo';
import type { Condicao, NivelAgua } from '@/lib/tipos';

const CONDICOES: readonly Condicao[] = ['areia_entulho', 'lixo', 'obstrucao_total', 'grade_quebrada'];
const NIVEIS: readonly NivelAgua[] = ['baixo', 'medio', 'alto'];
const RAIO_PONTO_M = 30;
const FOTO_MAX = 2 * 1024 * 1024;
const COOKIE = 'dp_disp';

function texto(form: FormData, nome: string): string {
  const valor = form.get(nome);
  return typeof valor === 'string' ? valor.trim() : '';
}

function numero(valor: string): number | null {
  if (valor === '') return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

function ehArquivo(valor: FormDataEntryValue | null): valor is File {
  return typeof valor === 'object' && valor != null && typeof (valor as File).arrayBuffer === 'function' && 'size' in valor;
}

function dispositivoDe(request: NextRequest): { id: string; novo: boolean } {
  const atual = request.cookies.get(COOKIE)?.value;
  if (atual && /^[A-Za-z0-9_-]{8,80}$/.test(atual)) return { id: atual, novo: false };
  return { id: randomBytes(16).toString('hex'), novo: true };
}

function responder(corpo: unknown, status: number, dispositivo: { id: string; novo: boolean }) {
  const res = NextResponse.json(corpo, { status });
  if (dispositivo.novo) {
    res.cookies.set(COOKIE, dispositivo.id, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 400,
    });
  }
  return res;
}

export async function GET(request: NextRequest) {
  try {
    if (request.nextUrl.searchParams.get('lista') === '1') {
      if (!(await ehGestor())) return jsonErro('Acesso só para o gestor.', 401);
      return Response.json(await listarRelatosRecentes(50));
    }
    const perto = request.nextUrl.searchParams.get('perto');
    if (!perto) return jsonErro('Informe perto=lat,lng.', 400);
    const [latTxt, lngTxt] = perto.split(',');
    const lat = numero(latTxt?.trim() ?? '');
    const lng = numero(lngTxt?.trim() ?? '');
    if (lat == null || lng == null || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return jsonErro('Coordenadas inválidas.', 400);
    }
    await io();
    const agora = new Date().toISOString();
    const pontos = await listarPontos(agora);
    const [ponto] = proximos({ lat, lng }, pontos, RAIO_PONTO_M);
    if (!ponto) return Response.json({ ponto: null });
    return Response.json({ ponto: { id: ponto.id, nome: ponto.nome, rua: ponto.rua, lat: ponto.lat, lng: ponto.lng } });
  } catch (erro) {
    return falhaInterna(erro);
  }
}

export async function POST(request: NextRequest) {
  await io();
  const agora = new Date();
  const dispositivo = dispositivoDe(request);

  let form: FormData;
  try {
    form = await request.formData();
  } catch (erro) {
    unstable_rethrow(erro);
    return responder({ erro: 'Envio inválido.' }, 400, dispositivo);
  }

  const tipo = texto(form, 'tipo');
  if (tipo !== 'boca' && tipo !== 'rua') {
    return responder({ erro: 'Tipo de relato inválido. Use boca ou rua.' }, 400, dispositivo);
  }
  const lat = numero(texto(form, 'lat'));
  const lng = numero(texto(form, 'lng'));
  if (lat == null || lng == null || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return responder({ erro: 'Coordenadas inválidas.' }, 400, dispositivo);
  }

  const pontoTxt = texto(form, 'ponto_id');
  let pontoId: number | null = null;
  if (pontoTxt !== '') {
    const id = idInteiro(pontoTxt);
    if (id == null) return responder({ erro: 'Ponto inválido.' }, 400, dispositivo);
    pontoId = id;
  }

  let condicao: Condicao | null = null;
  let nivelAgua: NivelAgua | null = null;
  if (tipo === 'boca') {
    const valor = texto(form, 'condicao');
    if (!CONDICOES.includes(valor as Condicao)) {
      return responder({ erro: 'Informe a condição da boca de lobo.' }, 400, dispositivo);
    }
    condicao = valor as Condicao;
  } else {
    const valor = texto(form, 'nivel_agua');
    if (!NIVEIS.includes(valor as NivelAgua)) {
      return responder({ erro: 'Informe o nível da água.' }, 400, dispositivo);
    }
    nivelAgua = valor as NivelAgua;
    pontoId = null;
  }

  const arquivo = form.get('foto');
  if (!ehArquivo(arquivo) || arquivo.size === 0) {
    return responder({ erro: 'Envie uma foto.' }, 400, dispositivo);
  }
  if (arquivo.size > FOTO_MAX) return responder({ erro: 'A foto passa de 2 MB.' }, 400, dispositivo);
  const mime = arquivo.type || 'image/jpeg';
  if (!mime.startsWith('image/')) return responder({ erro: 'A foto precisa ser uma imagem.' }, 400, dispositivo);

  try {
    const pontos = await listarPontos(agora.toISOString());
    if (pontoId != null && !pontos.some((p) => p.id === pontoId)) {
      return responder({ erro: 'Ponto não encontrado.' }, 400, dispositivo);
    }
    if (tipo === 'boca' && pontoId != null) {
      const repetido = await dispositivoJaConfirmou(dispositivo.id, pontoId, inicioDoDiaBahia(agora));
      if (repetido) {
        return responder({ erro: 'Este aparelho já confirmou este ponto hoje.' }, 409, dispositivo);
      }
    }

    const perto = proximos({ lat, lng }, pontos, RAIO_PONTO_M)[0];
    const gravado = await criarRelato({
      tipo: tipo as TipoRelato,
      lat,
      lng,
      pontoId,
      condicao,
      nivelAgua,
      dispositivo: dispositivo.id,
      criadoEm: agora.toISOString(),
      foto: { mime, dados: Buffer.from(await arquivo.arrayBuffer()) },
    });
    return responder(
      { protocolo: gravado.protocolo, ...(perto ? { pontoSugerido: perto.id } : {}) },
      201,
      dispositivo,
    );
  } catch (erro) {
    return falhaInterna(erro, 'Não foi possível registrar o relato agora. Tente de novo.');
  }
}
