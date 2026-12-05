import { describe, it, expect } from 'vitest';
import { gerarRota } from '@/lib/rota';
import { distanciaM, proximos } from '@/lib/geo';
import type { Cor, PontoAvaliado } from '@/lib/tipos';

const BASE = { lat: -12.93, lng: -38.5 };
let seq = 0;
const p = (cor: Cor, nota: number, dLat = 0): PontoAvaliado => {
  const id = ++seq;
  return {
    id, nome: `P${id}`, rua: 'R', lat: BASE.lat + dLat, lng: BASE.lng + id * 0.0003, historico: 'sem',
    pontoBaixo: false, ultimaLimpeza: '2026-11-01T00:00:00Z', reparoEstrutural: false, verificar: false,
    avaliacao: { nota, cor, limpoRecente: false, partes: { chuva: 0, historico: 0, estado: 0, tempoMare: 0 }, explicacao: [] },
  };
};
const lote = (n: number, cor: Cor, nota: (i: number) => number) => Array.from({ length: n }, (_, i) => p(cor, nota(i)));

describe('gerarRota', () => {
  const criticos = lote(19, 'critico', (i) => 75 + i);
  const atencao = lote(5, 'atencao', () => 50);
  const todos = [...criticos, ...atencao, p('reparo', 99), p('controlado', 10)];

  it('1 equipe: 12 cobertos com maior nota e 7 descobertos', () => {
    const r = gerarRota(todos, 1, BASE);
    expect(r.capacidade).toBe(12);
    const ids = r.rotas.flatMap((x) => x.itens.map((i) => i.pontoId));
    expect(ids).toHaveLength(12);
    const maiores = [...criticos].sort((a, b) => b.avaliacao.nota - a.avaliacao.nota).slice(0, 12).map((x) => x.id);
    expect(new Set(ids)).toEqual(new Set(maiores));
    expect(r.descobertos).toHaveLength(7);
  });

  it('2 equipes: nenhum descoberto e atenção completa a capacidade', () => {
    const r = gerarRota(todos, 2, BASE);
    expect(r.descobertos).toEqual([]);
    expect(r.rotas).toHaveLength(2);
    expect(r.rotas.flatMap((x) => x.itens)).toHaveLength(24);
  });

  it('reparo nunca entra na rota', () => {
    const r = gerarRota(todos, 3, BASE);
    const reparo = todos.find((x) => x.avaliacao.cor === 'reparo')!;
    expect(r.rotas.flatMap((x) => x.itens.map((i) => i.pontoId))).not.toContain(reparo.id);
  });

  it('poucos críticos: atenção preenche; zero críticos não dá erro', () => {
    const r = gerarRota([...lote(3, 'critico', () => 80), ...lote(20, 'atencao', () => 50)], 1, BASE);
    expect(r.rotas[0].itens).toHaveLength(12);
    expect(r.descobertos).toEqual([]);
    expect(gerarRota(lote(4, 'controlado', () => 10), 1, BASE).descobertos).toEqual([]);
  });

  it('ordem de visita começa no ponto mais próximo da base', () => {
    const r = gerarRota(todos, 1, BASE);
    const primeiro = todos.find((x) => x.id === r.rotas[0].itens[0].pontoId)!;
    const selecionados = r.rotas[0].itens.map((i) => todos.find((x) => x.id === i.pontoId)!);
    const maisPerto = Math.min(...selecionados.map((x) => distanciaM(BASE, x)));
    expect(distanciaM(BASE, primeiro)).toBe(maisPerto);
    expect(r.rotas[0].itens.map((i) => i.ordem)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  it('curva mostra o efeito de cada equipe a mais', () => {
    const r = gerarRota(todos, 1, BASE);
    expect(r.curva.slice(0, 3)).toEqual([
      { equipes: 1, cobertos: 12, descobertos: 7 },
      { equipes: 2, cobertos: 19, descobertos: 0 },
      { equipes: 3, cobertos: 19, descobertos: 0 },
    ]);
  });
});

describe('geo', () => {
  it('0,001 grau de latitude ≈ 111 m', () => {
    expect(Math.abs(distanciaM({ lat: -12.93, lng: -38.5 }, { lat: -12.931, lng: -38.5 }) - 111)).toBeLessThan(2);
  });
  it('proximos filtra pelo raio e ordena', () => {
    const a = { lat: -12.93, lng: -38.5 };
    const itens = [{ lat: -12.9305, lng: -38.5, n: 2 }, { lat: -12.9301, lng: -38.5, n: 1 }, { lat: -12.94, lng: -38.5, n: 3 }];
    expect(proximos(a, itens, 100).map((x) => x.n)).toEqual([1, 2]);
  });
});
