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

export interface Cenario {
  chuvaMm24h: number;
  mareAlta: boolean;
  /** ISO 8601 */
  agora: string;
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
