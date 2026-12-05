import { describe, it, expect } from 'vitest';
import { pontosDemo, relatosDemo, PONTO_DEMO_JURADO } from '@/lib/demo';
import { avaliarPonto, PESOS_PADRAO } from '@/lib/indice';
import type { Cenario, Condicao, Pesos, Ponto, RelatoBoca } from '@/lib/tipos';

const AGORA = '2026-12-05T01:00:00-03:00';
const diasAtras = (d: number) =>
  new Date(Date.parse(AGORA) - d * 86400000).toISOString();

const ponto = (p: Partial<Ponto> = {}): Ponto => ({
  id: 1,
  nome: 'P1',
  rua: 'Rua X',
  lat: -12.93,
  lng: -38.5,
  historico: 'recorrente',
  pontoBaixo: false,
  ultimaLimpeza: diasAtras(40),
  reparoEstrutural: false,
  ...p,
});

const relato = (
  condicao: Condicao,
  dias = 1,
  extra: Partial<RelatoBoca> = {}
): RelatoBoca => ({
  id: Math.random(),
  pontoId: 1,
  condicao,
  criadoEm: diasAtras(dias),
  status: 'valido',
  ...extra,
});

const cen = (
  chuvaMm24h: number,
  mareAlta = false,
  pesos?: Pesos
): Cenario => ({
  chuvaMm24h,
  mareAlta,
  agora: AGORA,
  ...(pesos ? { pesos } : {}),
});

describe('avaliarPonto com pesos ajustáveis (RF04)', () => {
  it('PESOS_PADRAO corresponde exatamente aos valores padrão do MVP', () => {
    expect(PESOS_PADRAO).toEqual({
      chuva: [10, 20, 35],
      historico: { sem: 0, eventual: 10, recorrente: 20, cronico: 30 },
      condicao: { areia_entulho: 10, lixo: 15, obstrucao_total: 25 },
      confirmacao: 3,
      tetoEstado: 25,
      semLimpeza: 5,
      mare: 5,
      limiteCritico: 75,
      limiteAtencao: 45,
    });
  });

  it('pesos padrão produzem resultado idêntico ao cenário sem pesos em toda a demo', () => {
    const pontos = pontosDemo(AGORA);
    const relatos = relatosDemo(AGORA);

    for (const mm of [0, 10, 20, 40]) {
      for (const mareAlta of [false, true]) {
        for (const p of pontos) {
          const rs = relatos.filter((r) => r.pontoId === p.id);
          const semPesos = avaliarPonto(p, rs, cen(mm, mareAlta));
          const comPadrao = avaliarPonto(p, rs, cen(mm, mareAlta, PESOS_PADRAO));
          expect(comPadrao).toEqual(semPesos);
        }
      }
    }
  });

  it('dobrar o peso da chuva muda a nota, as partes e a explicação', () => {
    const pesosChuvaDobrada: Pesos = {
      ...PESOS_PADRAO,
      chuva: [20, 40, 70],
    };

    const p = ponto();
    const padrao40 = avaliarPonto(p, [], cen(40));
    const dobrado40 = avaliarPonto(p, [], cen(40, false, pesosChuvaDobrada));

    expect(padrao40.nota).toBe(60);
    expect(dobrado40.partes.chuva).toBe(70);
    expect(dobrado40.nota).toBe(95);
    expect(dobrado40.cor).toBe('critico');
    expect(dobrado40.explicacao[0]).toBe('Chuva prevista 40 mm em 24 h: +70');

    // Outras faixas também seguem os novos pesos
    expect(avaliarPonto(p, [], cen(0, false, pesosChuvaDobrada)).partes.chuva).toBe(0);
    expect(avaliarPonto(p, [], cen(8, false, pesosChuvaDobrada)).partes.chuva).toBe(20);
    expect(avaliarPonto(p, [], cen(25, false, pesosChuvaDobrada)).partes.chuva).toBe(40);
  });

  it('limite crítico menor aumenta a quantidade de pontos críticos na demo', () => {
    const pontos = pontosDemo(AGORA);
    const relatos = relatosDemo(AGORA);

    const contarCriticos = (pesos?: Pesos) =>
      pontos.filter(
        (p) =>
          avaliarPonto(
            p,
            relatos.filter((r) => r.pontoId === p.id),
            cen(40, false, pesos)
          ).cor === 'critico'
      ).length;

    const criticosPadrao = contarCriticos();
    const criticosComLimite60 = contarCriticos({
      ...PESOS_PADRAO,
      limiteCritico: 60,
    });

    expect(criticosPadrao).toBe(18);
    expect(criticosComLimite60).toBeGreaterThan(criticosPadrao);

    // Ponto 17 (nota 60 sem relato) vira crítico quando limiteCritico = 60
    const ponto17 = pontos.find((p) => p.id === PONTO_DEMO_JURADO)!;
    const avalPonto17 = avaliarPonto(
      ponto17,
      relatos.filter((r) => r.pontoId === ponto17.id),
      cen(40, false, { ...PESOS_PADRAO, limiteCritico: 60 })
    );
    expect(avalPonto17).toMatchObject({ nota: 60, cor: 'critico' });
  });

  it('ajusta limite de atenção entre controlado e atenção', () => {
    const p = ponto({ historico: 'eventual', ultimaLimpeza: diasAtras(10) });
    // 20 mm (20) + eventual (10) = 30
    expect(avaliarPonto(p, [], cen(20)).cor).toBe('controlado');
    expect(
      avaliarPonto(p, [], cen(20, false, { ...PESOS_PADRAO, limiteAtencao: 30 }))
        .cor
    ).toBe('atencao');
  });

  it('aplica pesos customizados de histórico, condição, confirmação, teto, sem limpeza e maré e reflete na explicação', () => {
    const pesosCustom: Pesos = {
      chuva: [5, 10, 15],
      historico: { sem: 2, eventual: 8, recorrente: 14, cronico: 22 },
      condicao: { areia_entulho: 6, lixo: 12, obstrucao_total: 20 },
      confirmacao: 5,
      tetoEstado: 18,
      semLimpeza: 9,
      mare: 11,
      limiteCritico: 80,
      limiteAtencao: 40,
    };

    const p = ponto({
      historico: 'cronico',
      pontoBaixo: true,
      ultimaLimpeza: diasAtras(45),
    });
    const rs = [relato('lixo'), relato('areia_entulho'), relato('areia_entulho')];
    // chuva(40) = 15, historico(cronico) = 22, estado = min(18, 12 + 5*2) = 18, tempo = 9, mare = 11 -> nota = 75
    const a = avaliarPonto(p, rs, cen(40, true, pesosCustom));

    expect(a.partes).toEqual({
      chuva: 15,
      historico: 22,
      estado: 18,
      tempoMare: 20,
    });
    expect(a.nota).toBe(75);
    expect(a.cor).toBe('atencao'); // 75 < limiteCritico (80), >= limiteAtencao (40)
    expect(a.explicacao).toContain('Chuva prevista 40 mm em 24 h: +15');
    expect(a.explicacao).toContain('Histórico de alagamento crônico: +22');
    expect(a.explicacao).toContain('Estado atual lixo (3 relatos): +18');
    expect(a.explicacao).toContain('45 dias sem limpeza: +9');
    expect(a.explicacao).toContain('Maré alta em ponto baixo: +11');
  });

  it('mantém as regras de precedência mesmo com pesos alterados', () => {
    const pesosBaixos: Pesos = {
      ...PESOS_PADRAO,
      chuva: [1, 2, 3],
      historico: { sem: 0, eventual: 0, recorrente: 0, cronico: 0 },
      condicao: { areia_entulho: 1, lixo: 2, obstrucao_total: 3 },
      limiteCritico: 95,
    };

    // Obstrução total com > 30 mm continua crítico mesmo com nota baixa
    const a = avaliarPonto(
      ponto({ historico: 'sem', ultimaLimpeza: diasAtras(10) }),
      [relato('obstrucao_total')],
      cen(40, false, pesosBaixos)
    );
    expect(a.nota).toBe(6);
    expect(a.cor).toBe('critico');

    // Grade quebrada continua reparo mesmo com limite crítico muito baixo
    const b = avaliarPonto(
      ponto(),
      [relato('grade_quebrada')],
      cen(40, false, { ...PESOS_PADRAO, limiteCritico: 10 })
    );
    expect(b.cor).toBe('reparo');
  });
});
