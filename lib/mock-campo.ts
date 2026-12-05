import { BASE, pontosDemo, relatosDemo } from './demo';
import { distanciaM } from './geo';
import { avaliarPonto } from './indice';
import { gerarRota, PONTOS_POR_EQUIPE } from './rota';
import type {
  Cenario,
  Ponto,
  PontoAvaliado,
  RespostaPontos,
  ResultadoRota,
} from './tipos';

export const AGORA_CAMPO_PADRAO = '2026-12-04T22:00:00-03:00';
export const RAIO_MAXIMO_CAMPO_M = 50;

const EXECUCOES_STORAGE_KEY = 'drenaprev_execucoes_campo_mock';

export interface IndicadoresRelatorio {
  criticos: number;
  cobertos: number;
  descobertos: number;
  limposNoCiclo: number;
  relatosRecebidos: number;
  relatosValidados: number;
  fotosRuaAlagada: number;
  previsaoMm: number | null;
}

export interface ExecucaoRegistrada {
  id: string;
  pontoId: number;
  lat: number;
  lng: number;
  distanciaM: number;
  justificativa?: string;
  fechadoEm: string;
  fotoPreviewUrl?: string;
  origem: 'api' | 'mock';
}

export type ResultadoExecucaoMock =
  | {
      ok: true;
      execucao: ExecucaoRegistrada;
      pontoAtualizado: PontoAvaliado;
    }
  | {
      ok: false;
      codigo: 'DISTANCIA' | 'PONTO_NAO_ENCONTRADO';
      mensagem: string;
      distanciaM?: number;
      limiteM?: number;
    };

export function lerExecucoesMock(): Record<number, ExecucaoRegistrada> {
  if (typeof window === 'undefined') return {};
  try {
    const bruto = window.sessionStorage.getItem(EXECUCOES_STORAGE_KEY);
    if (!bruto) return {};
    const parsed = JSON.parse(bruto) as Record<string, ExecucaoRegistrada>;
    const mapa: Record<number, ExecucaoRegistrada> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k);
      if (Number.isFinite(id) && v) {
        mapa[id] = v;
      }
    }
    return mapa;
  } catch {
    return {};
  }
}

export function salvarExecucaoMock(execucao: ExecucaoRegistrada): void {
  if (typeof window === 'undefined') return;
  try {
    const atual = lerExecucoesMock();
    const copiaLeve: ExecucaoRegistrada = {
      ...execucao,
      fotoPreviewUrl: undefined,
    };
    atual[execucao.pontoId] = copiaLeve;
    window.sessionStorage.setItem(EXECUCOES_STORAGE_KEY, JSON.stringify(atual));
  } catch {
    // ignora erro de armazenamento
  }
}

export function obterExecucaoPontoMock(
  pontoId: number
): ExecucaoRegistrada | null {
  const todas = lerExecucoesMock();
  return todas[pontoId] ?? null;
}

function aplicarExecucoesNosPontos(
  pontosBase: Ponto[],
  execucoes: Record<number, ExecucaoRegistrada>
): Ponto[] {
  return pontosBase.map((p) => {
    const exec = execucoes[p.id];
    if (!exec) return p;
    return {
      ...p,
      ultimaLimpeza: exec.fechadoEm,
    };
  });
}

export function obterPontosAvaliadosCampoMock(
  chuvaMm24h = 40,
  mareAlta = false,
  agora = AGORA_CAMPO_PADRAO
): RespostaPontos {
  const execucoes = lerExecucoesMock();
  let referenciaAgora = agora;
  for (const exec of Object.values(execucoes)) {
    if (Date.parse(exec.fechadoEm) > Date.parse(referenciaAgora)) {
      referenciaAgora = exec.fechadoEm;
    }
  }

  const cenario: Cenario = {
    chuvaMm24h,
    mareAlta,
    agora: referenciaAgora,
  };

  const pontosBase = aplicarExecucoesNosPontos(pontosDemo(agora), execucoes);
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

export function obterPontoCampoMock(
  pontoId: number,
  chuvaMm24h = 40,
  mareAlta = false
): PontoAvaliado | null {
  const resp = obterPontosAvaliadosCampoMock(chuvaMm24h, mareAlta);
  return resp.pontos.find((p) => p.id === pontoId) ?? null;
}

export function marcarPontoComoFechadoLocal(
  ponto: PontoAvaliado,
  fechadoEm = new Date().toISOString()
): PontoAvaliado {
  return {
    ...ponto,
    ultimaLimpeza: fechadoEm,
    avaliacao: {
      ...ponto.avaliacao,
      cor: 'controlado',
      limpoRecente: true,
      explicacao: [
        'Limpeza concluída em campo neste ciclo (≤7 dias sem relato posterior): controlado',
        ...ponto.avaliacao.explicacao.filter(
          (l) => !l.toLowerCase().includes('limpo')
        ),
      ],
    },
  };
}

export function simularFechamentoPontoMock(params: {
  ponto: PontoAvaliado;
  lat: number;
  lng: number;
  justificativa?: string;
  fotoPreviewUrl?: string;
}): ResultadoExecucaoMock {
  const { ponto, lat, lng, justificativa, fotoPreviewUrl } = params;

  const distM = Math.round(distanciaM({ lat, lng }, ponto));
  const justificativaLimpa = justificativa?.trim() ?? '';

  if (distM > RAIO_MAXIMO_CAMPO_M && !justificativaLimpa) {
    return {
      ok: false,
      codigo: 'DISTANCIA',
      distanciaM: distM,
      limiteM: RAIO_MAXIMO_CAMPO_M,
      mensagem: `Localização a ${distM} m do ponto (limite de ${RAIO_MAXIMO_CAMPO_M} m). Informe uma justificativa para concluir o fechamento.`,
    };
  }

  const fechadoEm = new Date().toISOString();
  const execucao: ExecucaoRegistrada = {
    id: `EXEC-${ponto.id}-${Date.now().toString(36).toUpperCase()}`,
    pontoId: ponto.id,
    lat,
    lng,
    distanciaM: distM,
    justificativa: justificativaLimpa || undefined,
    fechadoEm,
    fotoPreviewUrl,
    origem: 'mock',
  };

  salvarExecucaoMock(execucao);

  return {
    ok: true,
    execucao,
    pontoAtualizado: marcarPontoComoFechadoLocal(ponto, fechadoEm),
  };
}

export function obterRotaCampoMock(
  chuvaMm24h: number,
  mareAlta: boolean,
  equipes: number
): { respostaPontos: RespostaPontos; resultadoRota: ResultadoRota } {
  const respostaPontos = obterPontosAvaliadosCampoMock(chuvaMm24h, mareAlta);
  const resultadoRota = gerarRota(
    respostaPontos.pontos,
    equipes,
    BASE,
    PONTOS_POR_EQUIPE
  );
  return { respostaPontos, resultadoRota };
}

/**
 * Fallback temporário de GET /api/indicadores enquanto a rota não entra no master:
 * calcula críticos, cobertos, descobertos e limposNoCiclo a partir dos dados REAIS
 * de GET /api/pontos + POST /api/rotas, preenchendo os demais contadores com estimativa local.
 */
export function derivarIndicadoresDeDadosReais(
  respostaPontos: RespostaPontos,
  resultadoRota: ResultadoRota,
  previsaoMm: number | null
): IndicadoresRelatorio {
  const criticos = respostaPontos.contadores.criticos;
  const descobertos = resultadoRota.descobertos.length;
  const cobertos = Math.max(0, criticos - descobertos);
  const limposNoCiclo = respostaPontos.pontos.filter(
    (p) => p.avaliacao.limpoRecente
  ).length;

  const relatosBase = relatosDemo(AGORA_CAMPO_PADRAO);
  const relatosRecebidos = relatosBase.length;
  const relatosValidados = relatosBase.filter(
    (r) => r.status === 'valido'
  ).length;
  const fotosRuaAlagada = respostaPontos.pontos.filter(
    (p) => p.verificar
  ).length;

  return {
    criticos,
    cobertos,
    descobertos,
    limposNoCiclo,
    relatosRecebidos,
    relatosValidados,
    fotosRuaAlagada,
    previsaoMm,
  };
}

export function ehErroDeDistanciaApi(
  status: number,
  payload: unknown,
  textoBruto = ''
): { ehDistancia: boolean; mensagem: string; distanciaM?: number } {
  const obj =
    payload && typeof payload === 'object'
      ? (payload as Record<string, unknown>)
      : {};

  const mensagemCandidata =
    (typeof obj.mensagem === 'string' && obj.mensagem) ||
    (typeof obj.message === 'string' && obj.message) ||
    (typeof obj.erro === 'string' && obj.erro) ||
    (typeof obj.error === 'string' && obj.error) ||
    (typeof obj.detail === 'string' && obj.detail) ||
    textoBruto ||
    '';

  const codigo = String(obj.codigo ?? obj.code ?? obj.tipo ?? '').toUpperCase();
  const flagExplicita =
    obj.precisaJustificativa === true ||
    obj.exigeJustificativa === true ||
    obj.requiresJustification === true ||
    obj.foraDoRaio === true ||
    codigo.includes('DISTAN') ||
    codigo.includes('RAIO') ||
    codigo.includes('JUSTIFICATIVA');

  const regexDistancia =
    /dist[aâ]nc|longe|fora do raio|justificativ|afastad|raio|metros/i;

  const ehDistancia =
    status >= 400 &&
    status < 500 &&
    (flagExplicita || regexDistancia.test(mensagemCandidata));

  const distanciaRaw = obj.distanciaM ?? obj.distancia_m ?? obj.distancia;
  const distanciaNum =
    typeof distanciaRaw === 'number' && Number.isFinite(distanciaRaw)
      ? Math.round(distanciaRaw)
      : undefined;

  return {
    ehDistancia,
    mensagem:
      mensagemCandidata ||
      (ehDistancia
        ? 'Sua localização está distante do ponto cadastrado. Informe uma justificativa para concluir o fechamento.'
        : `Erro ao registrar fechamento (HTTP ${status}).`),
    distanciaM: distanciaNum,
  };
}
