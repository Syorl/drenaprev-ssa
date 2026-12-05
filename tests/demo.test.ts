import { describe, it, expect } from 'vitest';
import { BASE, PONTO_DEMO_JURADO, pontosDemo, relatosDemo } from '@/lib/demo';
import { avaliarPonto } from '@/lib/indice';
import { gerarRota } from '@/lib/rota';
import type { PontoAvaliado, RelatoBoca } from '@/lib/tipos';

const AGORA = '2026-12-05T01:00:00-03:00';
const pontos = pontosDemo(AGORA);
const relatos = relatosDemo(AGORA);

const avaliar = (mm: number, rs: RelatoBoca[] = relatos): PontoAvaliado[] =>
  pontos.map((p) => ({
    ...p,
    verificar: false,
    avaliacao: avaliarPonto(p, rs.filter((r) => r.pontoId === p.id), { chuvaMm24h: mm, mareAlta: false, agora: AGORA }),
  }));
const criticos = (ps: PontoAvaliado[]) => ps.filter((p) => p.avaliacao.cor === 'critico').length;

describe('roteiro da demo', () => {
  it('40 pontos: 8 crônicos, 12 recorrentes, 12 eventuais, 8 sem registro', () => {
    const conta = (h: string) => pontos.filter((p) => p.historico === h).length;
    expect([pontos.length, conta('cronico'), conta('recorrente'), conta('eventual'), conta('sem')]).toEqual([40, 8, 12, 12, 8]);
  });

  it('0 mm: nenhum vermelho', () => expect(criticos(avaliar(0))).toBe(0));
  it('40 mm: 18 vermelhos', () => expect(criticos(avaliar(40))).toBe(18));

  it('1 equipe: 12 cobertos e 6 descobertos', () => {
    const r = gerarRota(avaliar(40), 1, BASE);
    expect(r.rotas[0].itens).toHaveLength(12);
    expect(r.descobertos).toHaveLength(6);
  });

  it('foto de lixo no Ponto 17: 60 → 75 e descobertos sobem para 7', () => {
    const antes = avaliar(40).find((p) => p.id === PONTO_DEMO_JURADO)!;
    expect(antes.avaliacao.nota).toBe(60);
    const comFoto = [...relatos, { id: 999, pontoId: PONTO_DEMO_JURADO, condicao: 'lixo' as const, criadoEm: AGORA, status: 'valido' as const }];
    const depois = avaliar(40, comFoto);
    expect(depois.find((p) => p.id === PONTO_DEMO_JURADO)!.avaliacao).toMatchObject({ nota: 75, cor: 'critico' });
    expect(gerarRota(depois, 1, BASE).descobertos).toHaveLength(7);
    const duas = gerarRota(depois, 2, BASE);
    expect(duas.descobertos).toHaveLength(0);
    expect(duas.curva[1]).toEqual({ equipes: 2, cobertos: 19, descobertos: 0 });
  });

  it('a carga é sempre igual', () => expect(pontosDemo(AGORA)).toEqual(pontos));
});
