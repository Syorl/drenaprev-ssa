import type { Condicao, NivelAgua } from './tipos';

/**
 * Mock temporário exclusivo da listagem de triagem do gestor (/gestor/relatos)
 * enquanto GET /api/relatos?lista=1 não está disponível.
 */

export const AGORA_DEMO_PADRAO = '2026-12-04T22:00:00-03:00';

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
