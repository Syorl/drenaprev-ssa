import { describe, it, expect } from 'vitest';
import { avaliarPonto } from '@/lib/indice';
import type { Ponto, RelatoBoca, Cenario, Condicao } from '@/lib/tipos';

const AGORA = '2026-12-04T22:00:00-03:00';
const diasAtras = (d: number) => new Date(Date.parse(AGORA) - d * 86400000).toISOString();

const ponto = (p: Partial<Ponto> = {}): Ponto => ({
  id: 1, nome: 'P1', rua: 'Rua X', lat: -12.93, lng: -38.5, historico: 'recorrente',
  pontoBaixo: false, ultimaLimpeza: diasAtras(40), reparoEstrutural: false, ...p,
});
const relato = (condicao: Condicao, dias = 1, extra: Partial<RelatoBoca> = {}): RelatoBoca => ({
  id: Math.random(), pontoId: 1, condicao, criadoEm: diasAtras(dias), status: 'valido', ...extra,
});
const cen = (chuvaMm24h: number, mareAlta = false): Cenario => ({ chuvaMm24h, mareAlta, agora: AGORA });

describe('avaliarPonto', () => {
  it('Ponto 17 da demo: 60 sem relato, 75 com lixo', () => {
    expect(avaliarPonto(ponto(), [], cen(40))).toMatchObject({ nota: 60, cor: 'atencao' });
    expect(avaliarPonto(ponto(), [relato('lixo')], cen(40))).toMatchObject({ nota: 75, cor: 'critico' });
  });

  it('crônico com areia sob 40 mm é crítico; sob 0 mm não', () => {
    const p = ponto({ historico: 'cronico', ultimaLimpeza: diasAtras(20) });
    expect(avaliarPonto(p, [relato('areia_entulho')], cen(40))).toMatchObject({ nota: 75, cor: 'critico' });
    expect(avaliarPonto(p, [relato('areia_entulho')], cen(0)).cor).not.toBe('critico');
  });

  it('obstrução total com mais de 30 mm é crítico qualquer que seja o histórico', () => {
    const p = ponto({ historico: 'eventual', ultimaLimpeza: diasAtras(10) });
    expect(avaliarPonto(p, [relato('obstrucao_total')], cen(40)).cor).toBe('critico');
    // 30 mm não é "mais de 30": 20 + 10 + 25 = 55
    expect(avaliarPonto(p, [relato('obstrucao_total')], cen(30))).toMatchObject({ nota: 55, cor: 'atencao' });
  });

  it('limpo há até 7 dias sem relato posterior fica controlado', () => {
    const p = ponto({ historico: 'cronico', ultimaLimpeza: diasAtras(5) });
    const a = avaliarPonto(p, [relato('obstrucao_total', 6)], cen(40));
    expect(a).toMatchObject({ limpoRecente: true, cor: 'controlado' });
    const b = avaliarPonto(p, [relato('obstrucao_total', 2)], cen(40));
    expect(b.limpoRecente).toBe(false);
    expect(b.cor).toBe('critico');
  });

  it('grade quebrada ou reparo estrutural vira reparo', () => {
    expect(avaliarPonto(ponto(), [relato('grade_quebrada')], cen(40)).cor).toBe('reparo');
    expect(avaliarPonto(ponto({ reparoEstrutural: true }), [relato('obstrucao_total')], cen(40)).cor).toBe('reparo');
  });

  it('relato invalidado não conta', () => {
    const a = avaliarPonto(ponto(), [relato('obstrucao_total', 1, { status: 'invalidado' })], cen(40));
    expect(a.partes.estado).toBe(0);
  });

  it('confirmações somam 3 até o teto de 25', () => {
    expect(avaliarPonto(ponto(), [relato('areia_entulho'), relato('areia_entulho')], cen(0)).partes.estado).toBe(13);
    const cinco = Array.from({ length: 5 }, () => relato('obstrucao_total'));
    expect(avaliarPonto(ponto(), cinco, cen(0)).partes.estado).toBe(25);
  });

  it('maré alta soma 5 só em ponto baixo', () => {
    expect(avaliarPonto(ponto(), [], cen(0, true)).partes.tempoMare).toBe(5);
    expect(avaliarPonto(ponto({ pontoBaixo: true }), [], cen(0, true)).partes.tempoMare).toBe(10);
  });

  it('faixas de chuva 0/10/20/35', () => {
    const chuva = (mm: number) => avaliarPonto(ponto(), [], cen(mm)).partes.chuva;
    expect([chuva(0), chuva(5), chuva(10), chuva(11), chuva(30), chuva(31)]).toEqual([0, 10, 10, 20, 20, 35]);
  });

  it('explica cada parte em português', () => {
    const a = avaliarPonto(ponto(), [relato('lixo')], cen(40));
    expect(a.explicacao.join(' ')).toContain('40 mm');
    expect(a.explicacao.length).toBeGreaterThanOrEqual(4);
  });
});
