// Carga fictícia do piloto na Calçada. Os números do roteiro da demo dependem dela
// (ver tests/demo.test.ts). Coordenadas aproximadas, apenas para simulação.
import type { Historico, Ponto, RelatoBoca } from './tipos';

export const BASE = { lat: -12.9268, lng: -38.5052 }; // base da equipe (simulada)
export const CENTRO_MAPA = { lat: -12.9285, lng: -38.5040 };
export const PONTO_DEMO_JURADO = 17;

const RUAS = [
  'Av. Jequitaia',
  'Largo da Calçada',
  'Rua Barão de Cotegipe',
  'Rua da Calçada',
  'Travessa da Estação',
  'Rua Luiz Maria',
  'Ladeira da Calçada',
  'Rua do Mercado',
];

// gerador determinístico, para a carga ser sempre igual
function aleatorio(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const DIA = 86400000;
const atras = (agora: string, dias: number) => new Date(Date.parse(agora) - dias * DIA).toISOString();

function historicoDe(id: number): Historico {
  if (id <= 8) return 'cronico';
  if (id <= 20) return 'recorrente';
  if (id <= 32) return 'eventual';
  return 'sem';
}

/** ids 1–8 crônicos, 9–20 recorrentes, 21–32 eventuais, 33–40 sem registro. */
export const IDS_OBSTRUCAO_TOTAL = [9, 10, 11, 12, 13, 14, 15, 16, 18, 19];

export function pontosDemo(agora: string): Ponto[] {
  const rnd = aleatorio(42);
  return Array.from({ length: 40 }, (_, i) => {
    const id = i + 1;
    const lat = CENTRO_MAPA.lat + (rnd() - 0.5) * 0.008;
    const lng = CENTRO_MAPA.lng + (rnd() - 0.5) * 0.008;
    const critico = id <= 8 || IDS_OBSTRUCAO_TOTAL.includes(id);
    let dias: number;
    if (id === PONTO_DEMO_JURADO) dias = 40;
    else if (critico) dias = 15 + Math.floor(rnd() * 46); // 15–60
    else dias = 3 + Math.floor(rnd() * 58); // 3–60
    return {
      id,
      nome: `Ponto ${id}`,
      rua: RUAS[i % RUAS.length],
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      historico: historicoDe(id),
      pontoBaixo: id !== PONTO_DEMO_JURADO && id % 3 === 0,
      ultimaLimpeza: atras(agora, dias),
      reparoEstrutural: false,
    };
  });
}

export function relatosDemo(agora: string): RelatoBoca[] {
  const relatos: RelatoBoca[] = [];
  let id = 1;
  for (let p = 1; p <= 8; p++) {
    relatos.push({ id: id++, pontoId: p, condicao: 'areia_entulho', criadoEm: atras(agora, 1 + (p % 3)), status: 'valido' });
  }
  for (const p of IDS_OBSTRUCAO_TOTAL) {
    relatos.push({ id: id++, pontoId: p, condicao: 'obstrucao_total', criadoEm: atras(agora, 1 + (p % 3)), status: 'valido' });
  }
  return relatos;
}
