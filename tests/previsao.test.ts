import { describe, it, expect } from 'vitest';
import { maiorChuva24h } from '@/lib/previsao';

const horas = Array.from({ length: 72 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 4, i));
  return d.toISOString().slice(0, 16);
});

describe('maiorChuva24h', () => {
  it('soma a pior janela de 24 h dentro de 48 h a partir de agora', () => {
    const mm = horas.map((_, i) => (i >= 30 && i < 40 ? 4 : 0)); // 40 mm entre 06h e 16h do dia 5
    expect(maiorChuva24h(horas, mm, '2026-12-04T22:30')).toBe(40);
  });
  it('ignora chuva que já passou e trata null como 0', () => {
    const mm = horas.map((_, i) => (i < 10 ? 9 : null));
    expect(maiorChuva24h(horas, mm, '2026-12-04T22:00')).toBe(0);
  });
});
