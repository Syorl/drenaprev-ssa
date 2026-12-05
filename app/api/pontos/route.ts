import type { NextRequest } from 'next/server';
import { falhaInterna, jsonErro } from '@/app/api/_lib/http';
import { montarPontos, pesosDeQuery } from '@/app/api/_lib/pontos';

function chuvaDe(valor: string | null): number | null {
  if (valor == null || valor === '') return 0;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0 || n > 1000) return null;
  return n;
}

function mareDe(valor: string | null): boolean | null {
  if (valor == null || valor === '' || valor === '0' || valor === 'false') return false;
  if (valor === '1' || valor === 'true') return true;
  return null;
}

export async function GET(request: NextRequest) {
  const chuva = chuvaDe(request.nextUrl.searchParams.get('chuva'));
  if (chuva == null) return jsonErro('Informe a chuva em milímetros.', 400);
  const mare = mareDe(request.nextUrl.searchParams.get('mare'));
  if (mare == null) return jsonErro('Informe se a maré está alta.', 400);
  try {
    return Response.json(
      await montarPontos(chuva, mare, pesosDeQuery(request.nextUrl.searchParams.get('pesos'))),
    );
  } catch (erro) {
    return falhaInterna(erro);
  }
}
