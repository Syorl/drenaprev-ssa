/** Maior soma de chuva em 24 h consecutivas dentro das próximas 48 h, a partir de agora. */
export function maiorChuva24h(horas: string[], mm: (number | null)[], agoraLocal: string): number {
  const inicio = horas.findIndex((h) => h >= agoraLocal.slice(0, 13));
  if (inicio < 0) return 0;
  const janela = mm.slice(inicio, inicio + 48).map((v) => v ?? 0);
  let maior = 0;
  for (let i = 0; i + 24 <= Math.max(janela.length, 24); i++) {
    const soma = janela.slice(i, i + 24).reduce((a, b) => a + b, 0);
    maior = Math.max(maior, soma);
  }
  return Math.round(maior * 10) / 10;
}
