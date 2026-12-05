import { connection } from 'next/server';
import { montarPontos, pesosDeQuery } from '@/app/api/_lib/pontos';
import { contarRelatos } from '@/app/api/execucoes/_db';
import { BASE } from '@/lib/demo';
import { maiorChuva24h } from '@/lib/previsao';
import { gerarRota } from '@/lib/rota';

const URL_PREVISAO =
  'https://api.open-meteo.com/v1/forecast?latitude=-12.945&longitude=-38.4995&hourly=precipitation&forecast_days=3&timezone=America%2FBahia';
const TRINTA_MIN = 30 * 60 * 1000;

let cachePrevisao: { em: number; mm: number } | null = null;

function inteiro(url: URL, chave: string, padrao: number): number | null {
  const bruto = url.searchParams.get(chave);
  if (bruto === null || bruto.trim() === '') return padrao;
  const n = Number(bruto);
  if (!Number.isFinite(n)) return null;
  return n;
}

function mareAlta(url: URL): boolean {
  const bruto = (url.searchParams.get('mare') ?? '').trim().toLowerCase();
  return bruto === '1' || bruto === 'true' || bruto === 'sim';
}

/** Mesma janela da rota de previsão: maior soma de 24 h nas próximas 48 h. */
async function previsaoMm(): Promise<number | null> {
  if (cachePrevisao && Date.now() - cachePrevisao.em < TRINTA_MIN) return cachePrevisao.mm;
  try {
    const resposta = await fetch(URL_PREVISAO, { signal: AbortSignal.timeout(8000) });
    if (!resposta.ok) return null;
    const json = (await resposta.json()) as { hourly?: { time?: string[]; precipitation?: (number | null)[] } };
    const horas = json.hourly?.time;
    const mm = json.hourly?.precipitation;
    if (!horas || !mm) return null;
    const agoraBahia = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 16);
    const valor = maiorChuva24h(horas, mm, agoraBahia);
    cachePrevisao = { em: Date.now(), mm: valor };
    return valor;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const chuva = inteiro(url, 'chuva', 40);
  const equipes = inteiro(url, 'equipes', 1);
  if (chuva === null || chuva < 0 || chuva > 500) {
    return Response.json({ erro: 'Informe a chuva em mm, entre 0 e 500.' }, { status: 400 });
  }
  if (equipes === null || !Number.isInteger(equipes) || equipes < 1 || equipes > 20) {
    return Response.json({ erro: 'Informe o número de equipes, de 1 a 20.' }, { status: 400 });
  }

  try {
    const [resposta, totais] = await Promise.all([
      montarPontos(chuva, mareAlta(url), pesosDeQuery(url.searchParams.get('pesos'))),
      contarRelatos(),
    ]);
    // montarPontos aplica avaliarPonto; aqui a capacidade entra por gerarRota.
    const criticos = resposta.contadores.criticos;
    const descobertos = gerarRota(resposta.pontos, equipes, BASE).descobertos.length;
    return Response.json({
      criticos,
      cobertos: Math.max(0, criticos - descobertos),
      descobertos,
      limposNoCiclo: resposta.pontos.filter((p) => p.avaliacao.limpoRecente).length,
      relatosRecebidos: totais.relatosRecebidos,
      relatosValidados: totais.relatosValidados,
      fotosRuaAlagada: resposta.pontos.filter((p) => p.verificar).length,
      previsaoMm: await previsaoMm(),
    });
  } catch {
    return Response.json({ erro: 'Não foi possível ler os indicadores agora.' }, { status: 422 });
  }
}
