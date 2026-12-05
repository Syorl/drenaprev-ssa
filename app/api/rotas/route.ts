import { unstable_rethrow } from 'next/navigation';
import { BASE } from '@/lib/demo';
import { gerarRota } from '@/lib/rota';
import { montarPontos, pesosDeValor } from '@/app/api/_lib/pontos';

function mareDe(valor: unknown): boolean | null {
  if (valor == null) return false;
  if (typeof valor === 'boolean') return valor;
  if (valor === 1 || valor === '1' || valor === 'true') return true;
  if (valor === 0 || valor === '0' || valor === 'false') return false;
  return null;
}

export async function POST(request: Request) {
  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch (erro) {
    unstable_rethrow(erro);
    return Response.json({ erro: 'JSON inválido.' }, { status: 400 });
  }
  if (typeof corpo !== 'object' || corpo == null) {
    return Response.json({ erro: 'JSON inválido.' }, { status: 400 });
  }
  const dados = corpo as { chuva?: unknown; mare?: unknown; equipes?: unknown; pesos?: unknown };
  const chuva = typeof dados.chuva === 'number' ? dados.chuva : Number(dados.chuva);
  const equipes = typeof dados.equipes === 'number' ? dados.equipes : Number(dados.equipes);
  const mare = mareDe(dados.mare);
  if (!Number.isFinite(chuva) || chuva < 0) {
    return Response.json({ erro: 'Informe a chuva em milímetros.' }, { status: 400 });
  }
  if (!Number.isInteger(equipes) || equipes < 0) {
    return Response.json({ erro: 'Informe o número de equipes.' }, { status: 400 });
  }
  if (mare == null) return Response.json({ erro: 'Informe se a maré está alta.' }, { status: 400 });

  const { pontos } = await montarPontos(chuva, mare, pesosDeValor(dados.pesos));
  return Response.json(gerarRota(pontos, equipes, BASE));
}
