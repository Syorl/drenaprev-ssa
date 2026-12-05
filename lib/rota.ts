import { distanciaM, type LatLng } from './geo';
import type { ItemRota, PontoAvaliado, ResultadoRota, RotaEquipe } from './tipos';

export const PONTOS_POR_EQUIPE = 12;

const porNota = (a: PontoAvaliado, b: PontoAvaliado) => b.avaliacao.nota - a.avaliacao.nota || a.id - b.id;

/** Vizinho mais próximo a partir da base. */
function ordenarPorVizinho(pontos: PontoAvaliado[], base: LatLng): PontoAvaliado[] {
  const restantes = [...pontos];
  const ordem: PontoAvaliado[] = [];
  let atual: LatLng = base;
  while (restantes.length) {
    let melhor = 0;
    for (let i = 1; i < restantes.length; i++) {
      if (distanciaM(atual, restantes[i]) < distanciaM(atual, restantes[melhor])) melhor = i;
    }
    atual = restantes.splice(melhor, 1)[0];
    ordem.push(atual as PontoAvaliado);
  }
  return ordem;
}

/**
 * A nota decide quem entra; a distância decide só a ordem de visita.
 * Críticos que não cabem na capacidade são os descobertos.
 */
export function gerarRota(
  pontos: PontoAvaliado[],
  equipes: number,
  base: LatLng,
  porEquipe = PONTOS_POR_EQUIPE,
): ResultadoRota {
  const capacidade = Math.max(0, equipes) * porEquipe;
  const criticos = pontos.filter((p) => p.avaliacao.cor === 'critico').sort(porNota);
  const atencao = pontos.filter((p) => p.avaliacao.cor === 'atencao').sort(porNota);

  const selecionados = criticos.slice(0, capacidade);
  if (selecionados.length < capacidade) selecionados.push(...atencao.slice(0, capacidade - selecionados.length));
  const descobertos = criticos.slice(capacidade).map((p) => p.id);

  const ordenados = ordenarPorVizinho(selecionados, base);
  const rotas: RotaEquipe[] = [];
  for (let e = 0; e < equipes; e++) {
    const fatia = ordenados.slice(e * porEquipe, (e + 1) * porEquipe);
    const itens: ItemRota[] = fatia.map((p, i) => ({ pontoId: p.id, ordem: i + 1, nota: p.avaliacao.nota }));
    rotas.push({ equipe: e + 1, itens });
  }

  const maxEquipes = Math.max(equipes + 2, 3);
  const curva = Array.from({ length: maxEquipes }, (_, i) => {
    const n = i + 1;
    const cobertos = Math.min(criticos.length, n * porEquipe);
    return { equipes: n, cobertos, descobertos: criticos.length - cobertos };
  });

  return { capacidade, rotas, descobertos, curva };
}
