// Carga fictícia do piloto na Calçada. Os números do roteiro da demo dependem dela
// (ver tests/demo.test.ts). Coordenadas aproximadas, apenas para simulação.
import type { Historico, Ponto, RelatoBoca } from './tipos';

export const BASE = { lat: -12.946039, lng: -38.500251 }; // Estação Ferroviária da Calçada
export const CENTRO_MAPA = { lat: -12.9450, lng: -38.4995 }; // Calçada (OpenStreetMap)
export const PONTO_DEMO_JURADO = 17;

// [id, lat, lng, rua]: posições sobre vias reais da Calçada e entorno (OpenStreetMap/Nominatim).
const POSICOES: [number, number, number, string][] = [
  [1, -12.946399, -38.502088, "Terminal da Calçada"],
  [2, -12.944434, -38.500736, "Rua Padre Antônio de Sá"],
  [3, -12.946238, -38.502151, "Terminal da Calçada"],
  [4, -12.945369, -38.501789, "Via sem nome (Calçada)"],
  [5, -12.94252, -38.496284, "Rua Nilo Peçanha"],
  [6, -12.942708, -38.499407, "Rua do Imperador"],
  [7, -12.944099, -38.49716, "Rua Nilo Peçanha"],
  [8, -12.944272, -38.501989, "Rua General Andréa"],
  [9, -12.947488, -38.496442, "Rua Major Cunha Matos"],
  [10, -12.941719, -38.497329, "Rua Luiz Maria"],
  [11, -12.944712, -38.501557, "Rua Barão de Cotegipe"],
  [12, -12.944636, -38.500724, "Rua Padre Antônio de Sá"],
  [13, -12.94186, -38.497591, "Rua Luiz Maria"],
  [14, -12.947728, -38.497681, "Travessa Barão da Vila da Barra 2"],
  [15, -12.945232, -38.502136, "Via sem nome (Calçada)"],
  [16, -12.948023, -38.498672, "Travessa Cabo Bartholomeu"],
  [17, -12.94195, -38.497766, "Rua Luiz Maria"],
  [18, -12.943335, -38.500466, "Rua do Imperador"],
  [19, -12.944811, -38.497547, "Rua Nilo Peçanha"],
  [20, -12.943064, -38.498768, "Rua Fernandes Vieira"],
  [21, -12.942062, -38.499949, "Rua Artur Santos"],
  [22, -12.947804, -38.501412, "Avenida Jequitaia"],
  [23, -12.945368, -38.501738, "Via sem nome (Calçada)"],
  [24, -12.94318, -38.49886, "Rua Fernandes Vieira"],
  [25, -12.942838, -38.500136, "Largo dos Mares"],
  [26, -12.946967, -38.500882, "Largo da Calçada"],
  [27, -12.948134, -38.500917, "Rua Elias Nazaré"],
  [28, -12.946212, -38.497192, "2 Travessa Lino Coutinho"],
  [29, -12.941792, -38.501352, "Rua Comendador Bastos"],
  [30, -12.942476, -38.498967, "Rua do Imperador"],
  [31, -12.946205, -38.500666, "Largo da Calçada"],
  [32, -12.947578, -38.496434, "Rua Major Cunha Matos"],
  [33, -12.94789, -38.497021, "Rua Sérgio Cardoso"],
  [34, -12.942944, -38.499848, "Rua do Imperador"],
  [35, -12.943478, -38.500693, "Rua do Imperador"],
  [36, -12.947444, -38.499547, "Rua Pedreira Franco"],
  [37, -12.947586, -38.501369, "Avenida Jequitaia"],
  [38, -12.944707, -38.497492, "Rua Nilo Peçanha"],
  [39, -12.945122, -38.501364, "Rua Barão de Cotegipe"],
  [40, -12.946722, -38.49823, "Avenida Padre Pires"],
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
    const [, lat, lng, rua] = POSICOES[i];
    const critico = id <= 8 || IDS_OBSTRUCAO_TOTAL.includes(id);
    let dias: number;
    if (id === PONTO_DEMO_JURADO) dias = 40;
    else if (critico) dias = 15 + Math.floor(rnd() * 46); // 15–60
    else dias = 3 + Math.floor(rnd() * 58); // 3–60
    return {
      id,
      nome: `Ponto ${id}`,
      rua,
      lat,
      lng,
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
