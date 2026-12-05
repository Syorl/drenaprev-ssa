import type { Avaliacao, Cenario, Condicao, Historico, Pesos, Ponto, RelatoBoca } from './tipos';

// Pesos e limites: hipóteses iniciais, ajustáveis pelo gestor.
export const PONTOS_HISTORICO: Record<Historico, number> = { sem: 0, eventual: 10, recorrente: 20, cronico: 30 };
export const PONTOS_CONDICAO: Record<Exclude<Condicao, 'grade_quebrada'>, number> = {
  areia_entulho: 10,
  lixo: 15,
  obstrucao_total: 25,
};
export const BONUS_CONFIRMACAO = 3;
export const TETO_ESTADO = 25;
export const LIMITE_CRITICO = 75;
export const LIMITE_ATENCAO = 45;
export const DIAS_LIMPO_RECENTE = 7;
export const DIAS_SEM_LIMPEZA = 30;
export const MM_OBSTRUCAO_CRITICA = 30;

export const PESOS_PADRAO: Pesos = {
  chuva: [10, 20, 35],
  historico: { ...PONTOS_HISTORICO },
  condicao: { ...PONTOS_CONDICAO },
  confirmacao: BONUS_CONFIRMACAO,
  tetoEstado: TETO_ESTADO,
  semLimpeza: 5,
  mare: 5,
  limiteCritico: LIMITE_CRITICO,
  limiteAtencao: LIMITE_ATENCAO,
};

const DIA_MS = 86400000;

const NOME_HISTORICO: Record<Historico, string> = {
  sem: 'sem registro',
  eventual: 'eventual',
  recorrente: 'recorrente',
  cronico: 'crônico',
};
const NOME_CONDICAO: Record<Condicao, string> = {
  areia_entulho: 'areia ou entulho',
  lixo: 'lixo',
  obstrucao_total: 'obstrução total',
  grade_quebrada: 'grade quebrada',
};

export function pontosChuva(mm: number, faixas: [number, number, number] = PESOS_PADRAO.chuva): number {
  if (mm <= 0) return 0;
  if (mm <= 10) return faixas[0];
  if (mm <= 30) return faixas[1];
  return faixas[2];
}

export function avaliarPonto(p: Ponto, relatos: RelatoBoca[], c: Cenario): Avaliacao {
  const pesos = c.pesos ?? PESOS_PADRAO;
  const agora = Date.parse(c.agora);
  const limpeza = Date.parse(p.ultimaLimpeza);
  const diasSemLimpeza = Math.floor((agora - limpeza) / DIA_MS);

  const validos = relatos.filter(
    (r) => r.pontoId === p.id && r.status === 'valido' && Date.parse(r.criadoEm) > limpeza,
  );

  // Estado atual: pior condição de limpeza + bônus por confirmação adicional, respeitando o teto.
  const deLimpeza = validos.filter((r) => r.condicao !== 'grade_quebrada');
  let estado = 0;
  let pior: Condicao | null = null;
  for (const r of deLimpeza) {
    const v = pesos.condicao[r.condicao as keyof Pesos['condicao']];
    if (pior === null || v > estado) {
      estado = v;
      pior = r.condicao;
    }
  }
  if (deLimpeza.length > 0) {
    const bonus = deLimpeza.length > 1 ? pesos.confirmacao * (deLimpeza.length - 1) : 0;
    estado = Math.min(pesos.tetoEstado, estado + bonus);
  }

  const chuva = pontosChuva(c.chuvaMm24h, pesos.chuva);
  const historico = pesos.historico[p.historico];
  const tempo = diasSemLimpeza > DIAS_SEM_LIMPEZA ? pesos.semLimpeza : 0;
  const mare = c.mareAlta && p.pontoBaixo ? pesos.mare : 0;
  const nota = chuva + historico + estado + tempo + mare;

  const explicacao = [
    `Chuva prevista ${c.chuvaMm24h} mm em 24 h: +${chuva}`,
    `Histórico de alagamento ${NOME_HISTORICO[p.historico]}: +${historico}`,
    pior
      ? `Estado atual ${NOME_CONDICAO[pior]}${deLimpeza.length > 1 ? ` (${deLimpeza.length} relatos)` : ''}: +${estado}`
      : 'Sem relato desde a última limpeza: +0',
    `${diasSemLimpeza} dias sem limpeza: +${tempo}`,
  ];
  if (mare) explicacao.push(`Maré alta em ponto baixo: +${mare}`);

  const base = { nota, partes: { chuva, historico, estado, tempoMare: tempo + mare }, explicacao };

  // Regras, nesta ordem.
  if (p.reparoEstrutural || validos.some((r) => r.condicao === 'grade_quebrada')) {
    return { ...base, cor: 'reparo', limpoRecente: false, explicacao: [...explicacao, 'Dano físico: pendência de reparo estrutural, separada da limpeza'] };
  }
  if (diasSemLimpeza <= DIAS_LIMPO_RECENTE && validos.length === 0) {
    return { ...base, cor: 'controlado', limpoRecente: true, explicacao: [...explicacao, `Limpo há ${diasSemLimpeza} dias, sem relato novo`] };
  }
  if (deLimpeza.some((r) => r.condicao === 'obstrucao_total') && c.chuvaMm24h > MM_OBSTRUCAO_CRITICA) {
    return { ...base, cor: 'critico', limpoRecente: false, explicacao: [...explicacao, `Obstrução total com mais de ${MM_OBSTRUCAO_CRITICA} mm previstos: crítico`] };
  }
  const cor = nota >= pesos.limiteCritico ? 'critico' : nota >= pesos.limiteAtencao ? 'atencao' : 'controlado';
  return { ...base, cor, limpoRecente: false };
}
