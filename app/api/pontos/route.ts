import type { NextRequest } from 'next/server';
import { montarPontos, pesosDeQuery } from '@/app/api/_lib/pontos';

function chuvaDe(valor: string | null): number | null {
  if (valor == null || valor === '') return 0;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function mareDe(valor: string | null): boolean {
  return valor === '1' || valor === 'true';
}

export async function GET(request: NextRequest) {
  const chuva = chuvaDe(request.nextUrl.searchParams.get('chuva'));
  if (chuva == null) return Response.json({ erro: 'Informe a chuva em milímetros.' }, { status: 400 });
  const resposta = await montarPontos(
    chuva,
    mareDe(request.nextUrl.searchParams.get('mare')),
    pesosDeQuery(request.nextUrl.searchParams.get('pesos')),
  );
  return Response.json(resposta);
}
