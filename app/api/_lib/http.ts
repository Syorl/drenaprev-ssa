import { unstable_rethrow } from 'next/navigation';

const INT4 = 2_147_483_647;

export function jsonErro(mensagem: string, status: number) {
  return Response.json({ erro: mensagem }, { status });
}

/** Id de tabela. Fora do inteiro do Postgres vira 4xx, não erro de banco. */
export function idInteiro(valor: string): number | null {
  if (!/^\d{1,10}$/.test(valor)) return null;
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1 || n > INT4) return null;
  return n;
}

/**
 * Falha de banco ou inesperada. O prerender do Next é relançado;
 * o cliente recebe 503 em português, nunca 500.
 */
export function falhaInterna(erro: unknown, mensagem = 'Não foi possível consultar os dados agora. Tente de novo.') {
  unstable_rethrow(erro);
  const texto = erro instanceof Error ? erro.message : String(erro);
  console.error(texto.replace(/postgres(?:ql)?:\/\/\S+/gi, 'postgresql://***'));
  return jsonErro(mensagem, 503);
}
