// Só lê a demo publicada. Não cria relato nem grava no banco.
// Uso: npx tsx scripts/checar-demo.ts https://drenaprev-ssa.vercel.app

interface PontoApi {
  id: number;
  avaliacao?: { nota?: number };
}

interface RespostaPontos {
  pontos?: PontoApi[];
  contadores?: { criticos?: number };
}

interface RespostaRota {
  rotas?: { itens?: unknown[] }[];
  descobertos?: number[];
}

interface RespostaPrevisao {
  mm?: unknown;
}

const base = process.argv[2]?.replace(/\/$/, '');
if (!base) {
  console.error('Uso: npx tsx scripts/checar-demo.ts https://drenaprev-ssa.vercel.app');
  process.exit(1);
}

let falhou = false;

function linha(ok: boolean, texto: string) {
  console.log(`${ok ? 'OK' : 'FALHOU'}  ${texto}`);
  if (!ok) falhou = true;
}

async function pedir(caminho: string, init?: RequestInit): Promise<{ status: number; json: unknown }> {
  const res = await fetch(`${base}${caminho}`, { ...init, signal: AbortSignal.timeout(20_000) });
  const texto = await res.text();
  try {
    return { status: res.status, json: texto ? JSON.parse(texto) : null };
  } catch {
    return { status: res.status, json: null };
  }
}

async function pontos(chuva: number): Promise<RespostaPontos | null> {
  const { status, json } = await pedir(`/api/pontos?chuva=${chuva}&mare=0`);
  if (status !== 200 || !json || typeof json !== 'object') return null;
  return json as RespostaPontos;
}

async function rotas(equipes: number): Promise<RespostaRota | null> {
  const { status, json } = await pedir('/api/rotas', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chuva: 40, mare: false, equipes }),
  });
  if (status !== 200 || !json || typeof json !== 'object') return null;
  return json as RespostaRota;
}

function cobertos(rota: RespostaRota): number {
  return (rota.rotas ?? []).reduce((n, equipe) => n + (equipe.itens?.length ?? 0), 0);
}

async function main() {
  try {
    const zero = await pontos(0);
    const criticosZero = zero?.contadores?.criticos;
    linha(criticosZero === 0, `chuva=0: ${criticosZero === 0 ? '0 críticos' : `esperava 0 críticos, veio ${criticosZero ?? 'sem resposta'}`}`);
  } catch (erro) {
    linha(false, `chuva=0: ${erro instanceof Error ? erro.message : 'falha de rede'}`);
  }

  let comChuva: RespostaPontos | null = null;
  try {
    comChuva = await pontos(40);
    const criticos = comChuva?.contadores?.criticos;
    linha(criticos === 18, `chuva=40: ${criticos === 18 ? '18 críticos' : `esperava 18 críticos, veio ${criticos ?? 'sem resposta'}`}`);
  } catch (erro) {
    linha(false, `chuva=40: ${erro instanceof Error ? erro.message : 'falha de rede'}`);
  }

  const ponto17 = comChuva?.pontos?.find((p) => p.id === 17);
  const nota = ponto17?.avaliacao?.nota;
  linha(nota === 60, `Ponto 17: ${nota === 60 ? 'nota 60' : `esperava nota 60, veio ${nota ?? 'ausente'}`}`);

  try {
    const uma = await rotas(1);
    const nCobertos = uma ? cobertos(uma) : null;
    const nDescobertos = uma?.descobertos?.length ?? null;
    const ok = nCobertos === 12 && nDescobertos === 6;
    linha(
      ok,
      ok
        ? '1 equipe: 12 cobertos e 6 descobertos'
        : `1 equipe: esperava 12 cobertos e 6 descobertos, veio ${nCobertos ?? 'sem resposta'} cobertos e ${nDescobertos ?? 'sem resposta'} descobertos`,
    );
  } catch (erro) {
    linha(false, `1 equipe: ${erro instanceof Error ? erro.message : 'falha de rede'}`);
  }

  try {
    const duas = await rotas(2);
    const nDescobertos = duas?.descobertos?.length ?? null;
    linha(
      nDescobertos === 0,
      nDescobertos === 0
        ? '2 equipes: 0 descobertos'
        : `2 equipes: esperava 0 descobertos, veio ${nDescobertos ?? 'sem resposta'}`,
    );
  } catch (erro) {
    linha(false, `2 equipes: ${erro instanceof Error ? erro.message : 'falha de rede'}`);
  }

  try {
    const { status, json } = await pedir('/api/previsao');
    const mm = (json as RespostaPrevisao | null)?.mm;
    const ok = status === 200 && typeof mm === 'number' && Number.isFinite(mm);
    linha(ok, ok ? `previsão: mm numérico (${mm})` : `previsão: esperava mm numérico, veio ${status} ${mm === null ? 'null' : typeof mm}`);
  } catch (erro) {
    linha(false, `previsão: ${erro instanceof Error ? erro.message : 'falha de rede'}`);
  }

  try {
    const { status } = await pedir('/api/relatos?lista=1');
    linha(status === 401, status === 401 ? 'lista sem cookie: 401' : `lista sem cookie: esperava 401, veio ${status}`);
  } catch (erro) {
    linha(false, `lista sem cookie: ${erro instanceof Error ? erro.message : 'falha de rede'}`);
  }

  if (falhou) process.exit(1);
}

main().catch((erro: unknown) => {
  console.log(`FALHOU  ${erro instanceof Error ? erro.message : 'erro inesperado'}`);
  process.exit(1);
});
