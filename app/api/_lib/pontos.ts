import { io } from 'next/cache';
import { distanciaM } from '@/lib/geo';
import { avaliarPonto } from '@/lib/indice';
import { listarPontos, listarRelatosBoca, listarRelatosRua } from '@/lib/db';
import type { Cenario, PontoAvaliado, RespostaPontos } from '@/lib/tipos';

const RAIO_RUA_M = 100;
const JANELA_RUA_MS = 48 * 60 * 60 * 1000;

export async function montarPontos(chuvaMm24h: number, mareAlta: boolean): Promise<RespostaPontos> {
  await io();
  const agora = new Date().toISOString();
  const cenario: Cenario = { chuvaMm24h, mareAlta, agora };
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
