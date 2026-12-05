import { maiorChuva24h } from '@/lib/previsao';
import type { RespostaPrevisao } from '@/lib/tipos';

const URL_PREVISAO =
  'https://api.open-meteo.com/v1/forecast?latitude=-12.945&longitude=-38.4995&hourly=precipitation&forecast_days=3&timezone=America%2FBahia';

let cache: { em: number; dados: RespostaPrevisao } | null = null;
const TRINTA_MIN = 30 * 60 * 1000;

function agoraEmSalvador(): string {
  // Salvador é UTC-3 o ano todo.
  return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 16);
}

export async function GET() {
  if (cache && Date.now() - cache.em < TRINTA_MIN) return Response.json(cache.dados);
  try {
    const r = await fetch(URL_PREVISAO, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`open-meteo ${r.status}`);
    const j = (await r.json()) as { hourly: { time: string[]; precipitation: (number | null)[] } };
    const dados: RespostaPrevisao = {
      mm: maiorChuva24h(j.hourly.time, j.hourly.precipitation, agoraEmSalvador()),
      geradaEm: new Date().toISOString(),
      fonte: 'Open-Meteo',
    };
    cache = { em: Date.now(), dados };
    return Response.json(dados);
  } catch {
    const falha: RespostaPrevisao = { mm: null, geradaEm: new Date().toISOString(), fonte: 'indisponível' };
    return Response.json(falha);
  }
}
