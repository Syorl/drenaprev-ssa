// Contrato comum do DrenaPrev SSA. Só o coordenador altera este arquivo.

export type Historico = 'sem' | 'eventual' | 'recorrente' | 'cronico';
export type Condicao = 'areia_entulho' | 'lixo' | 'obstrucao_total' | 'grade_quebrada';
export type NivelAgua = 'baixo' | 'medio' | 'alto';
export type Cor = 'critico' | 'atencao' | 'controlado' | 'reparo';

export interface Ponto {
  id: number;
  nome: string;
  rua: string;
  lat: number;
  lng: number;
  historico: Historico;
  pontoBaixo: boolean;
  /** ISO 8601 */
  ultimaLimpeza: string;
  reparoEstrutural: boolean;
}

export interface RelatoBoca {
  id: number;
  pontoId: number;
  condicao: Condicao;
  /** ISO 8601 */
  criadoEm: string;
  status: 'valido' | 'invalidado';
}

/** Pesos da nota (RF04). Sem pesos no cenário, valem os padrões de lib/indice.ts. */
export interface Pesos {
  /** pontos para chuva >0–10 mm, >10–30 mm e >30 mm */
  chuva: [number, number, number];
  historico: Record<Historico, number>;
  condicao: { areia_entulho: number; lixo: number; obstrucao_total: number };
  confirmacao: number;
  tetoEstado: number;
  semLimpeza: number;
  mare: number;
  limiteCritico: number;
  limiteAtencao: number;
}

export interface Cenario {
  chuvaMm24h: number;
  mareAlta: boolean;
  /** ISO 8601 */
  agora: string;
  /** RF04: pesos ajustados pelo gestor; ausente = padrão */
  pesos?: Pesos;
}

export interface Avaliacao {
  nota: number;
  cor: Cor;
  limpoRecente: boolean;
  partes: { chuva: number; historico: number; estado: number; tempoMare: number };
  explicacao: string[];
}

export interface PontoAvaliado extends Ponto {
  avaliacao: Avaliacao;
  /** Há foto de rua alagada válida a até 100 m nas últimas 48 h. */
  verificar: boolean;
  /** RF12: mais de 3 desobstruções emergenciais (fechamentos) em 60 dias. */
  reincidente?: boolean;
  /** RF02: ids de fotos aprovadas do ponto (antes e depois), mais recentes primeiro. */
  fotosAprovadas?: number[];
}

export interface ItemRota {
  pontoId: number;
  ordem: number;
  nota: number;
}

export interface RotaEquipe {
  equipe: number;
  itens: ItemRota[];
}

export interface ResultadoRota {
  capacidade: number;
  rotas: RotaEquipe[];
  /** ids dos críticos que não couberam */
  descobertos: number[];
  curva: { equipes: number; cobertos: number; descobertos: number }[];
}

export interface RespostaPontos {
  cenario: Cenario;
  pontos: PontoAvaliado[];
  contadores: { criticos: number; atencao: number; controlados: number; reparo: number };
}

export interface RespostaPrevisao {
  /** maior chuva acumulada em 24 h dentro das próximas 48 h; null se a previsão falhou */
  mm: number | null;
  geradaEm: string;
  fonte: string;
}

// ---- Acesso por CPF (RNF02/RNF03) ----

export type Papel = 'cidadao' | 'gestor' | 'equipe';

export interface Sessao {
  usuarioId: number;
  papel: Papel;
  /** nome de exibição; o CPF nunca sai do servidor */
  nome: string;
}

/** Situação do relato vista pelo cidadão (RF08). */
export type StatusRelatoCidadao = 'em_analise' | 'validado' | 'atendido' | 'invalidado';
