import type {
  Avaliacao,
  Cenario,
  Condicao,
  Cor,
  Historico,
  NivelAgua,
  Ponto,
  PontoAvaliado,
  RelatoBoca,
  RespostaPontos,
  RespostaPrevisao,
  ResultadoRota,
  RotaEquipe,
} from './tipos';

/**
 * Fallback local enquanto as funções definitivas (lib/indice.ts, lib/rota.ts, lib/demo.ts)
 * e rotas de API (Task 5 / Task 8) são integradas na master.
 * Reproduz integralmente o contrato da demo da Calçada (40 pontos).
 */

export const BASE_CALCADA = { lat: -12.9336, lng: -38.5014 };
export const CENTRO_CALCADA: [number, number] = [-12.9332, -38.5012];
export const POR_EQUIPE = 12;
export const AGORA_DEMO_PADRAO = '2026-12-04T22:00:00-03:00';

const PESO_CHUVA = (mm: number): number => {
  if (mm <= 0) return 0;
  if (mm <= 15) return 10;
  if (mm <= 30) return 20;
  return 35;
};

const PESO_HISTORICO: Record<Historico, number> = {
  sem: 0,
  eventual: 10,
  recorrente: 20,
  cronico: 30,
};

const PESO_CONDICAO: Record<Condicao, number> = {
  areia_entulho: 10,
  lixo: 15,
  obstrucao_total: 25,
  grade_quebrada: 0,
};

export function distanciaM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function diasEntre(isoAntiga: string, isoAgora: string): number {
  const diffMs = new Date(isoAgora).getTime() - new Date(isoAntiga).getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function isoDiasAtras(agoraIso: string, dias: number): string {
  const d = new Date(agoraIso);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString();
}

export function avaliarPontoLocal(
  p: Ponto,
  relatosDoPonto: RelatoBoca[],
  c: Cenario
): Avaliacao {
  const limpezaTime = new Date(p.ultimaLimpeza).getTime();
  const diasSemLimpeza = diasEntre(p.ultimaLimpeza, c.agora);

  const relatosValidosPosteriores = relatosDoPonto.filter(
    (r) =>
      r.status === 'valido' && new Date(r.criadoEm).getTime() > limpezaTime
  );

  const temGradeQuebrada = relatosValidosPosteriores.some(
    (r) => r.condicao === 'grade_quebrada'
  );
  const temObstrucaoTotal = relatosValidosPosteriores.some(
    (r) => r.condicao === 'obstrucao_total'
  );
  const limpoRecente =
    diasSemLimpeza <= 7 && relatosValidosPosteriores.length === 0;

  const chuva = PESO_CHUVA(c.chuvaMm24h);
  const historico = PESO_HISTORICO[p.historico];

  let estado = 0;
  let piorCondicao: Condicao | null = null;
  if (relatosValidosPosteriores.length > 0) {
    let maiorPeso = -1;
    for (const r of relatosValidosPosteriores) {
      const peso = PESO_CONDICAO[r.condicao];
      if (peso > maiorPeso) {
        maiorPeso = peso;
        piorCondicao = r.condicao;
      }
    }
    const extras = Math.max(0, relatosValidosPosteriores.length - 1);
    estado = Math.min(25, Math.max(0, maiorPeso) + extras * 3);
  }

  let tempoMare = 0;
  if (diasSemLimpeza > 30) tempoMare += 5;
  if (c.mareAlta && p.pontoBaixo) tempoMare += 5;

  const nota = Math.min(100, chuva + historico + estado + tempoMare);

  let cor: Cor;
  if (p.reparoEstrutural || temGradeQuebrada) {
    cor = 'reparo';
  } else if (limpoRecente) {
    cor = 'controlado';
  } else if (temObstrucaoTotal && c.chuvaMm24h > 30) {
    cor = 'critico';
  } else if (nota >= 75) {
    cor = 'critico';
  } else if (nota >= 45) {
    cor = 'atencao';
  } else {
    cor = 'controlado';
  }

  const labelHistorico: Record<Historico, string> = {
    sem: 'Sem registro de alagamento',
    eventual: 'Histórico eventual',
    recorrente: 'Histórico recorrente',
    cronico: 'Histórico crônico',
  };

  const labelCondicao: Record<Condicao, string> = {
    areia_entulho: 'areia/entulho',
    lixo: 'lixo',
    obstrucao_total: 'obstrução total',
    grade_quebrada: 'grade quebrada',
  };

  const explicacao: string[] = [
    `Chuva prevista ${c.chuvaMm24h} mm/24h: +${chuva}`,
    `${labelHistorico[p.historico]}: +${historico}`,
  ];

  if (relatosValidosPosteriores.length > 0 && piorCondicao) {
    const extras = relatosValidosPosteriores.length - 1;
    explicacao.push(
      `Estado atual (${labelCondicao[piorCondicao]}${
        extras > 0 ? ` + ${extras} conf.` : ''
      }): +${estado}`
    );
  } else {
    explicacao.push('Sem relato após a última limpeza: +0');
  }

  if (diasSemLimpeza > 30) {
    explicacao.push(`Há ${diasSemLimpeza} dias sem limpeza (>30 dias): +5`);
  }
  if (c.mareAlta && p.pontoBaixo) {
    explicacao.push('Maré alta em ponto baixo: +5');
  } else if (diasSemLimpeza <= 30) {
    explicacao.push(`Tempo sem limpeza (${diasSemLimpeza} dias) e maré: +0`);
  }

  if (cor === 'reparo') {
    explicacao.push('Regra: requer reparo estrutural (não entra na rota de limpeza)');
  } else if (limpoRecente) {
    explicacao.push('Regra: limpo há ≤7 dias sem novo relato → controlado');
  } else if (temObstrucaoTotal && c.chuvaMm24h > 30) {
    explicacao.push('Regra: obstrução total com chuva >30 mm → crítico imediato');
  }

  return {
    nota,
    cor,
    limpoRecente,
    partes: { chuva, historico, estado, tempoMare },
    explicacao,
  };
}

interface PontoSeed {
  id: number;
  nome: string;
  rua: string;
  lat: number;
  lng: number;
  historico: Historico;
  pontoBaixo: boolean;
  diasLimpeza: number;
  reparoEstrutural?: boolean;
  relato?: Condicao;
  verificar?: boolean;
}

// 40 pontos em ruas reais da Calçada (Salvador, BA)
// Distribuição exata do contrato da demo:
// 8 crônicos (todos com relato areia_entulho)
// 12 recorrentes (10 com obstrucao_total, 2 sem relato — incluindo Ponto 17, fora de área baixa, 40 dias sem limpeza)
// 12 eventuais (sem relato; 2 com reparo estrutural; 3 limpos <= 7 dias)
// 8 sem registro (sem relato; alguns limpos <= 7 dias)
const PONTOS_SEED: PontoSeed[] = [
  // 1..8 Crônicos (8) — todos com relato areia_entulho
  { id: 1, nome: 'BL-01 Largo da Calçada', rua: 'Largo da Calçada, 12', lat: -12.9338, lng: -38.5015, historico: 'cronico', pontoBaixo: true, diasLimpeza: 22, relato: 'areia_entulho', verificar: true },
  { id: 2, nome: 'BL-02 Estação Ferroviária', rua: 'Av. Jequitaia, 145', lat: -12.9344, lng: -38.5021, historico: 'cronico', pontoBaixo: true, diasLimpeza: 19, relato: 'areia_entulho' },
  { id: 3, nome: 'BL-03 Viaduto São Joaquim', rua: 'Av. Eng. Oscar Pontes, 88', lat: -12.9355, lng: -38.5027, historico: 'cronico', pontoBaixo: true, diasLimpeza: 28, relato: 'areia_entulho' },
  { id: 4, nome: 'BL-04 Feira de São Joaquim', rua: 'Av. Eng. Oscar Pontes, 210', lat: -12.9367, lng: -38.5032, historico: 'cronico', pontoBaixo: true, diasLimpeza: 35, relato: 'areia_entulho', verificar: true },
  { id: 5, nome: 'BL-05 Esquina Fernandes Vieira', rua: 'Rua Fernandes Vieira, 34', lat: -12.9329, lng: -38.5004, historico: 'cronico', pontoBaixo: true, diasLimpeza: 24, relato: 'areia_entulho' },
  { id: 6, nome: 'BL-06 Largo dos Mares Sul', rua: 'Av. Fernandes da Cunha, 18', lat: -12.9316, lng: -38.5011, historico: 'cronico', pontoBaixo: true, diasLimpeza: 38, relato: 'areia_entulho' },
  { id: 7, nome: 'BL-07 Travessa Nilo Peçanha', rua: 'Rua Nilo Peçanha, 52', lat: -12.9322, lng: -38.5024, historico: 'cronico', pontoBaixo: true, diasLimpeza: 20, relato: 'areia_entulho' },
  { id: 8, nome: 'BL-08 Baixa do Fiscal', rua: 'Av. Frederico Pontes, 96', lat: -12.9349, lng: -38.5008, historico: 'cronico', pontoBaixo: true, diasLimpeza: 44, relato: 'areia_entulho' },

  // 9..20 Recorrentes (12) — 10 com obstrucao_total, 2 sem relato (id 17 e id 20)
  { id: 9, nome: 'BL-09 Barão de Cotegipe Sul', rua: 'Rua Barão de Cotegipe, 24', lat: -12.9311, lng: -38.5002, historico: 'recorrente', pontoBaixo: true, diasLimpeza: 26, relato: 'obstrucao_total' },
  { id: 10, nome: 'BL-10 Barão de Cotegipe Meio', rua: 'Rua Barão de Cotegipe, 112', lat: -12.9304, lng: -38.4995, historico: 'recorrente', pontoBaixo: false, diasLimpeza: 33, relato: 'obstrucao_total' },
  { id: 11, nome: 'BL-11 José Martins Tourinho', rua: 'Rua José Martins Tourinho, 41', lat: -12.9333, lng: -38.4996, historico: 'recorrente', pontoBaixo: false, diasLimpeza: 18, relato: 'obstrucao_total' },
  { id: 12, nome: 'BL-12 Padre Antônio de Sá', rua: 'Rua Padre Antônio de Sá, 77', lat: -12.9326, lng: -38.5017, historico: 'recorrente', pontoBaixo: true, diasLimpeza: 41, relato: 'obstrucao_total' },
  { id: 13, nome: 'BL-13 Cais da Calçada', rua: 'Av. Jequitaia, 260', lat: -12.9352, lng: -38.5016, historico: 'recorrente', pontoBaixo: true, diasLimpeza: 29, relato: 'obstrucao_total' },
  { id: 14, nome: 'BL-14 Rua do Uruguay', rua: 'Rua do Uruguay, 65', lat: -12.9301, lng: -38.5015, historico: 'recorrente', pontoBaixo: false, diasLimpeza: 36, relato: 'obstrucao_total' },
  { id: 15, nome: 'BL-15 Praça Irmã Dulce', rua: 'Av. Dendezeiros, 10', lat: -12.9295, lng: -38.5023, historico: 'recorrente', pontoBaixo: true, diasLimpeza: 22, relato: 'obstrucao_total' },
  { id: 16, nome: 'BL-16 Galeria Calçada', rua: 'Rua Fernandes Vieira, 128', lat: -12.9321, lng: -38.4992, historico: 'recorrente', pontoBaixo: false, diasLimpeza: 48, relato: 'obstrucao_total' },
  // PONTO 17 — contrato da demo: recorrente, fora de área baixa, 40 dias sem limpeza, sem relato
  { id: 17, nome: 'BL-17 Esquina Mares / Calçada', rua: 'Rua Nilo Peçanha, 140', lat: -12.9317, lng: -38.5030, historico: 'recorrente', pontoBaixo: false, diasLimpeza: 40 },
  { id: 18, nome: 'BL-18 Mercado do Peixe', rua: 'Av. Eng. Oscar Pontes, 315', lat: -12.9372, lng: -38.5025, historico: 'recorrente', pontoBaixo: true, diasLimpeza: 27, relato: 'obstrucao_total' },
  { id: 19, nome: 'BL-19 Acesso Ferry Boat', rua: 'Av. Eng. Oscar Pontes, 390', lat: -12.9364, lng: -38.5039, historico: 'recorrente', pontoBaixo: true, diasLimpeza: 34, relato: 'obstrucao_total' },
  { id: 20, nome: 'BL-20 Travessa dos Mares', rua: 'Largo dos Mares, 82', lat: -12.9308, lng: -38.5020, historico: 'recorrente', pontoBaixo: false, diasLimpeza: 25 },

  // 21..32 Eventuais (12) — sem relato
  { id: 21, nome: 'BL-21 Rua Regis Pacheco', rua: 'Rua Régis Pacheco, 19', lat: -12.9306, lng: -38.5008, historico: 'eventual', pontoBaixo: false, diasLimpeza: 32 },
  { id: 22, nome: 'BL-22 Rua Santa Clara', rua: 'Rua Santa Clara, 44', lat: -12.9314, lng: -38.4987, historico: 'eventual', pontoBaixo: false, diasLimpeza: 19 },
  { id: 23, nome: 'BL-23 Frederico Pontes Centro', rua: 'Av. Frederico Pontes, 180', lat: -12.9358, lng: -38.5002, historico: 'eventual', pontoBaixo: true, diasLimpeza: 45 },
  { id: 24, nome: 'BL-24 Rua Marquês de Pombal', rua: 'Rua Marquês de Pombal, 27', lat: -12.9336, lng: -38.4986, historico: 'eventual', pontoBaixo: false, diasLimpeza: 16 },
  { id: 25, nome: 'BL-25 Travessa do Cais', rua: 'Travessa do Cais, 9', lat: -12.9347, lng: -38.5029, historico: 'eventual', pontoBaixo: true, diasLimpeza: 51, reparoEstrutural: true },
  { id: 26, nome: 'BL-26 Rua Dr. Seabra Baixa', rua: 'Rua Dr. Seabra, 14', lat: -12.9361, lng: -38.5011, historico: 'eventual', pontoBaixo: false, diasLimpeza: 21 },
  { id: 27, nome: 'BL-27 Rua Conde de Porto Alegre', rua: 'Rua Conde de Porto Alegre, 53', lat: -12.9298, lng: -38.5004, historico: 'eventual', pontoBaixo: false, diasLimpeza: 5 },
  { id: 28, nome: 'BL-28 Rua Saldanha Marinho', rua: 'Rua Saldanha Marinho, 88', lat: -12.9325, lng: -38.4982, historico: 'eventual', pontoBaixo: false, diasLimpeza: 39 },
  { id: 29, nome: 'BL-29 Rua Melo Moraes Filho', rua: 'Rua Melo Moraes Filho, 31', lat: -12.9341, lng: -38.4991, historico: 'eventual', pontoBaixo: false, diasLimpeza: 4 },
  { id: 30, nome: 'BL-30 Praça da Calçada Norte', rua: 'Largo da Calçada, 98', lat: -12.9331, lng: -38.5022, historico: 'eventual', pontoBaixo: true, diasLimpeza: 55, reparoEstrutural: true },
  { id: 31, nome: 'BL-31 Rua Voluntários da Pátria', rua: 'Rua Voluntários da Pátria, 22', lat: -12.9302, lng: -38.5028, historico: 'eventual', pontoBaixo: false, diasLimpeza: 28 },
  { id: 32, nome: 'BL-32 Rua do Imperador', rua: 'Rua do Imperador, 64', lat: -12.9291, lng: -38.5013, historico: 'eventual', pontoBaixo: false, diasLimpeza: 6 },

  // 33..40 Sem registro (8) — sem relato
  { id: 33, nome: 'BL-33 Vila Operária Sul', rua: 'Rua Vila Operária, 11', lat: -12.9319, lng: -38.4978, historico: 'sem', pontoBaixo: false, diasLimpeza: 12 },
  { id: 34, nome: 'BL-34 Rua dos Tanoeiros', rua: 'Rua dos Tanoeiros, 37', lat: -12.9345, lng: -38.4981, historico: 'sem', pontoBaixo: false, diasLimpeza: 23 },
  { id: 35, nome: 'BL-35 Rua São João da Calçada', rua: 'Rua São João, 49', lat: -12.9353, lng: -38.4993, historico: 'sem', pontoBaixo: false, diasLimpeza: 3 },
  { id: 36, nome: 'BL-36 Praça dos Ferreiros', rua: 'Rua dos Ferreiros, 15', lat: -12.9366, lng: -38.5005, historico: 'sem', pontoBaixo: false, diasLimpeza: 17 },
  { id: 37, nome: 'BL-37 Rua Domingos Rabelo', rua: 'Rua Domingos Rabelo, 70', lat: -12.9293, lng: -38.4992, historico: 'sem', pontoBaixo: false, diasLimpeza: 29 },
  { id: 38, nome: 'BL-38 Travessa Cotegipe', rua: 'Travessa Barão de Cotegipe, 8', lat: -12.9312, lng: -38.4994, historico: 'sem', pontoBaixo: false, diasLimpeza: 5 },
  { id: 39, nome: 'BL-39 Rua Boa Vista da Calçada', rua: 'Rua Boa Vista, 61', lat: -12.9330, lng: -38.4976, historico: 'sem', pontoBaixo: false, diasLimpeza: 42 },
  { id: 40, nome: 'BL-40 Mirante de Água de Meninos', rua: 'Av. Jequitaia, 320', lat: -12.9369, lng: -38.5017, historico: 'sem', pontoBaixo: false, diasLimpeza: 60 },
];

export function mockRespostaPontos(
  chuvaMm24h: number,
  mareAlta: boolean,
  agora = AGORA_DEMO_PADRAO
): RespostaPontos {
  const cenario: Cenario = { chuvaMm24h, mareAlta, agora };
  let relatoId = 1;

  const pontos: PontoAvaliado[] = PONTOS_SEED.map((seed) => {
    const ponto: Ponto = {
      id: seed.id,
      nome: seed.nome,
      rua: seed.rua,
      lat: seed.lat,
      lng: seed.lng,
      historico: seed.historico,
      pontoBaixo: seed.pontoBaixo,
      ultimaLimpeza: isoDiasAtras(agora, seed.diasLimpeza),
      reparoEstrutural: Boolean(seed.reparoEstrutural),
    };

    const relatos: RelatoBoca[] = seed.relato
      ? [
          {
            id: relatoId++,
            pontoId: seed.id,
            condicao: seed.relato,
            criadoEm: isoDiasAtras(agora, 2),
            status: 'valido',
          },
        ]
      : [];

    return {
      ...ponto,
      avaliacao: avaliarPontoLocal(ponto, relatos, cenario),
      verificar: Boolean(seed.verificar),
    };
  });

  const contadores = { criticos: 0, atencao: 0, controlados: 0, reparo: 0 };
  for (const p of pontos) {
    if (p.avaliacao.cor === 'critico') contadores.criticos++;
    else if (p.avaliacao.cor === 'atencao') contadores.atencao++;
    else if (p.avaliacao.cor === 'controlado') contadores.controlados++;
    else if (p.avaliacao.cor === 'reparo') contadores.reparo++;
  }

  return { cenario, pontos, contadores };
}

function ordenarVizinhoMaisProximo(
  selecionados: PontoAvaliado[],
  base: { lat: number; lng: number }
): PontoAvaliado[] {
  const restantes = [...selecionados];
  const ordenados: PontoAvaliado[] = [];
  let atual = base;

  while (restantes.length > 0) {
    let melhorIdx = 0;
    let melhorDist = Infinity;
    for (let i = 0; i < restantes.length; i++) {
      const d = distanciaM(atual, restantes[i]);
      if (d < melhorDist) {
        melhorDist = d;
        melhorIdx = i;
      }
    }
    const proximo = restantes.splice(melhorIdx, 1)[0];
    ordenados.push(proximo);
    atual = proximo;
  }
  return ordenados;
}

export function gerarRotaLocal(
  pontos: PontoAvaliado[],
  equipes: number,
  base = BASE_CALCADA,
  porEquipe = POR_EQUIPE
): ResultadoRota {
  const criticos = pontos
    .filter((p) => p.avaliacao.cor === 'critico')
    .sort((a, b) => b.avaliacao.nota - a.avaliacao.nota || a.id - b.id);

  const atencao = pontos
    .filter((p) => p.avaliacao.cor === 'atencao')
    .sort((a, b) => b.avaliacao.nota - a.avaliacao.nota || a.id - b.id);

  const capacidade = Math.max(1, equipes) * porEquipe;
  const elegiveis = [...criticos, ...atencao];
  const selecionados = elegiveis.slice(0, capacidade);
  const selecionadosIds = new Set(selecionados.map((p) => p.id));

  const descobertos = criticos
    .filter((p) => !selecionadosIds.has(p.id))
    .map((p) => p.id);

  const ordenados = ordenarVizinhoMaisProximo(selecionados, base);
  const rotas: RotaEquipe[] = [];

  for (let eq = 0; eq < equipes; eq++) {
    const fatia = ordenados.slice(eq * porEquipe, (eq + 1) * porEquipe);
    rotas.push({
      equipe: eq + 1,
      itens: fatia.map((p, idx) => ({
        pontoId: p.id,
        ordem: idx + 1,
        nota: p.avaliacao.nota,
      })),
    });
  }

  const maxEq = Math.max(equipes + 2, 3);
  const curva: ResultadoRota['curva'] = [];
  for (let eq = 1; eq <= maxEq; eq++) {
    const cap = eq * porEquipe;
    const cobertos = Math.min(criticos.length, cap);
    const desc = Math.max(0, criticos.length - cobertos);
    curva.push({ equipes: eq, cobertos, descobertos: desc });
  }

  return { capacidade, rotas, descobertos, curva };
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
  let melhor: { id: number; nome: string; rua: string; distanciaM: number } | null =
    null;
  for (const s of PONTOS_SEED) {
    const d = distanciaM({ lat, lng }, { lat: s.lat, lng: s.lng });
    if (d <= raioM && (!melhor || d < melhor.distanciaM)) {
      melhor = { id: s.id, nome: s.nome, rua: s.rua, distanciaM: Math.round(d) };
    }
  }
  return melhor;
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
