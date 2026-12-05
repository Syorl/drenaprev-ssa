import { io } from 'next/cache';
import { distanciaM } from '@/lib/geo';
import { avaliarPonto } from '@/lib/indice';
import { listarPontos, listarRelatosBoca, listarRelatosRua } from '@/lib/db';
import type { Cenario, Pesos, PontoAvaliado, RespostaPontos } from '@/lib/tipos';

const RAIO_RUA_M = 100;
const JANELA_RUA_MS = 48 * 60 * 60 * 1000;

export function pesosDeValor(valor: unknown): Pesos | undefined {
  if (!valor || typeof valor !== 'object') return undefined;
  const p = valor as Pesos;
  if (!Array.isArray(p.chuva) || p.chuva.length !== 3) return undefined;
  if (!p.historico || !p.condicao) return undefined;
  return p;
}

export function pesosDeQuery(valor: string | null): Pesos | undefined {
  if (!valor) return undefined;
  try {
    return pesosDeValor(JSON.parse(valor));
  } catch {
    return undefined;
  }
}

export async function montarPontos(
  chuvaMm24h: number,
  mareAlta: boolean,
  pesos?: Pesos,
): Promise<RespostaPontos> {
  await io();
  const agora = new Date().toISOString();
  const cenario: Cenario = {
    chuvaMm24h,
    mareAlta,
    agora,
    ...(pesos ? { pesos } : {}),
  };
  const desde = new Date(Date.parse(agora) - JANELA_RUA_MS).toISOString();
  const [pontos, relatos, ruas] = await Promise.all([
    listarPontos(agora),
    listarRelatosBoca(agora),
    listarRelatosRua(desde),
  ]);
  const ruasValidas = ruas.filter((r) => r.status === 'valido');
  const avaliados: PontoAvaliado[] = pontos.map((p) => ({
    ...p,
    avaliacao: avaliarPonto(
      p,
      relatos.filter((r) => r.pontoId === p.id),
      cenario,
    ),
    verificar: ruasValidas.some((r) => distanciaM(p, r) <= RAIO_RUA_M),
  }));
  const contar = (cor: PontoAvaliado['avaliacao']['cor']) => avaliados.filter((p) => p.avaliacao.cor === cor).length;
  return {
    cenario,
    pontos: avaliados,
    contadores: {
      criticos: contar('critico'),
      atencao: contar('atencao'),
      controlados: contar('controlado'),
      reparo: contar('reparo'),
    },
  };
}
