import { unstable_rethrow } from 'next/navigation';
import { falhaInterna, jsonErro } from '@/app/api/_lib/http';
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
    return jsonErro('JSON inválido.', 400);
  }
  if (typeof corpo !== 'object' || corpo == null || Array.isArray(corpo)) {
    return jsonErro('JSON inválido.', 400);
  }
  const dados = corpo as { chuva?: unknown; mare?: unknown; equipes?: unknown; pesos?: unknown };
  const chuva = typeof dados.chuva === 'number' ? dados.chuva : Number(dados.chuva);
  const equipes = typeof dados.equipes === 'number' ? dados.equipes : Number(dados.equipes);
  const mare = mareDe(dados.mare);
  if (!Number.isFinite(chuva) || chuva < 0 || chuva > 1000) {
    return jsonErro('Informe a chuva em milímetros.', 400);
  }
  if (dados.equipes == null || dados.equipes === '' || !Number.isInteger(equipes) || equipes < 0 || equipes > 20) {
    return jsonErro('Informe o número de equipes.', 400);
  }
  if (mare == null) return jsonErro('Informe se a maré está alta.', 400);

  try {
    const { pontos } = await montarPontos(chuva, mare, pesosDeValor(dados.pesos));
    return Response.json(gerarRota(pontos, equipes, BASE));
  } catch (erro) {
    return falhaInterna(erro);
  }
}
