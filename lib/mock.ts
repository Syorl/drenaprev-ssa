import { BASE, CENTRO_MAPA, pontosDemo, relatosDemo } from './demo';
import { distanciaM, proximos } from './geo';
import { avaliarPonto } from './indice';
import { gerarRota, PONTOS_POR_EQUIPE } from './rota';
import type {
  Cenario,
  Condicao,
  NivelAgua,
  PontoAvaliado,
  RespostaPontos,
  RespostaPrevisao,
  ResultadoRota,
} from './tipos';

/**
 * Fallback local usando diretamente as regras e carga oficiais da demo
 * (lib/demo.ts, lib/indice.ts, lib/rota.ts, lib/geo.ts) enquanto as rotas
 * /api/pontos, /api/rotas e /api/relatos ainda não estão integradas.
 */

export const BASE_CALCADA = BASE;
export const CENTRO_CALCADA: [number, number] = [
  CENTRO_MAPA.lat,
  CENTRO_MAPA.lng,
];
export const POR_EQUIPE = PONTOS_POR_EQUIPE;
export const AGORA_DEMO_PADRAO = '2026-12-04T22:00:00-03:00';

export function mockRespostaPontos(
  chuvaMm24h: number,
  mareAlta: boolean,
  agora = AGORA_DEMO_PADRAO
): RespostaPontos {
  const cenario: Cenario = { chuvaMm24h, mareAlta, agora };
  const pontosBase = pontosDemo(agora);
  const relatos = relatosDemo(agora);

  const pontos: PontoAvaliado[] = pontosBase.map((p) => ({
    ...p,
    avaliacao: avaliarPonto(p, relatos, cenario),
    verificar: false,
  }));

  const contadores = { criticos: 0, atencao: 0, controlados: 0, reparo: 0 };
  for (const p of pontos) {
    if (p.avaliacao.cor === 'critico') contadores.criticos++;
    else if (p.avaliacao.cor === 'atencao') contadores.atencao++;
    else if (p.avaliacao.cor === 'controlado') contadores.controlados++;
    else if (p.avaliacao.cor === 'reparo') contadores.reparo++;
  }

  return { cenario, pontos, contadores };
}

export function gerarRotaLocal(
  pontos: PontoAvaliado[],
  equipes: number
): ResultadoRota {
  return gerarRota(pontos, equipes, BASE, PONTOS_POR_EQUIPE);
}

export function mockPrevisao(agora = AGORA_DEMO_PADRAO): RespostaPrevisao {
  return {
    mm: 40,
    geradaEm: agora,
    fonte: 'Open-Meteo (simulado)',
  };
}

export function buscarPontoProximoMock(
  lat: number,
  lng: number,
  raioM = 30
): { id: number; nome: string; rua: string; distanciaM: number } | null {
  const candidatos = proximos(
    { lat, lng },
    pontosDemo(AGORA_DEMO_PADRAO),
    raioM
  );
  const primeiro = candidatos[0];
  if (!primeiro) return null;
  return {
    id: primeiro.id,
    nome: primeiro.nome,
    rua: primeiro.rua,
    distanciaM: Math.round(distanciaM({ lat, lng }, primeiro)),
  };
}

export interface RelatoProtocoloMock {
  protocolo: string;
  tipo: 'boca' | 'rua';
  status: 'valido' | 'invalidado';
  criadoEm: string;
  fotoAprovada: boolean;
  condicao?: Condicao;
  nivelAgua?: NivelAgua;
  pontoNome?: string;
}

const STORAGE_KEY = 'drenaprev_relatos_mock';

export function salvarRelatoMock(relato: RelatoProtocoloMock): void {
  if (typeof window === 'undefined') return;
  try {
    const atual = JSON.parse(
      window.sessionStorage.getItem(STORAGE_KEY) || '{}'
    ) as Record<string, RelatoProtocoloMock>;
    atual[relato.protocolo] = relato;
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(atual));
  } catch {
    // ignore storage errors
  }
}

export function lerRelatoMock(protocolo: string): RelatoProtocoloMock | null {
  if (typeof window === 'undefined') return null;
  try {
    const atual = JSON.parse(
      window.sessionStorage.getItem(STORAGE_KEY) || '{}'
    ) as Record<string, RelatoProtocoloMock>;
    return atual[protocolo] ?? null;
  } catch {
    return null;
  }
}

export function gerarProtocoloMock(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let sufixo = '';
  for (let i = 0; i < 6; i++) {
    sufixo += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DP-${sufixo}`;
}

export interface RelatoListaGestor {
  id: number;
  protocolo: string;
  tipo: 'boca' | 'rua';
  condicao: Condicao | null;
  nivelAgua: NivelAgua | null;
  status: 'valido' | 'invalidado';
  criadoEm: string;
  fotoId: number | null;
  fotoAprovada: boolean;
  pontoId: number | null;
}

export function mockListaRelatosGestor(
  agora = AGORA_DEMO_PADRAO
): RelatoListaGestor[] {
  const baseMs = Date.parse(agora);
  const horasAtras = (h: number) => new Date(baseMs - h * 3600000).toISOString();

  return [
    {
      id: 101,
      protocolo: 'DP-8K4M2P',
      tipo: 'boca',
      condicao: 'lixo',
      nivelAgua: null,
      status: 'valido',
      criadoEm: horasAtras(1),
      fotoId: null,
      fotoAprovada: false,
      pontoId: 17,
    },
    {
      id: 102,
      protocolo: 'DP-3R7T9W',
      tipo: 'boca',
      condicao: 'obstrucao_total',
      nivelAgua: null,
      status: 'valido',
      criadoEm: horasAtras(3),
      fotoId: null,
      fotoAprovada: true,
      pontoId: 9,
    },
    {
      id: 103,
      protocolo: 'DP-5N2X6C',
      tipo: 'rua',
      condicao: null,
      nivelAgua: 'medio',
      status: 'valido',
      criadoEm: horasAtras(5),
      fotoId: null,
      fotoAprovada: false,
      pontoId: null,
    },
    {
      id: 104,
      protocolo: 'DP-9V4Q8H',
      tipo: 'boca',
      condicao: 'areia_entulho',
      nivelAgua: null,
      status: 'valido',
      criadoEm: horasAtras(12),
      fotoId: null,
      fotoAprovada: true,
      pontoId: 1,
    },
    {
      id: 105,
      protocolo: 'DP-2F6Y1J',
      tipo: 'boca',
      condicao: 'grade_quebrada',
      nivelAgua: null,
      status: 'invalidado',
      criadoEm: horasAtras(20),
      fotoId: null,
      fotoAprovada: false,
      pontoId: 25,
    },
  ];
}
