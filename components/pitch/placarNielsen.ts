/**
 * Lê o placar das 10 heurísticas de Nielsen em docs/QA.md.
 * Sem nota no ciclo mais recente, a linha fica pendente.
 *
 * Formatos aceitos na seção (título com "Nielsen" ou "heuríst"):
 * - tabela `| 1 | Visibilidade do status do sistema | 8 |`
 * - `1. Visibilidade do status do sistema — 8` ou `8/10`
 * - `nota: 8` / `placar: 8`
 * - linha `Nielsen: 8, 7, 9, 6, 8, 7, 5, 9, 6, 8` (dez notas, na ordem)
 */

export const FRASE_PENDENTE = 'avaliação em andamento';

export interface LinhaHeuristica {
  numero: number;
  nome: string;
  nota: number | null;
}

const HEURISTICAS: { numero: number; nome: string; aliases: string[] }[] = [
  {
    numero: 1,
    nome: 'Visibilidade do status do sistema',
    aliases: ['visibilidade do status', 'visibility of system status'],
  },
  {
    numero: 2,
    nome: 'Correspondência entre o sistema e o mundo real',
    aliases: ['mundo real', 'match between system and the real world'],
  },
  {
    numero: 3,
    nome: 'Controle e liberdade do usuário',
    aliases: ['controle e liberdade', 'liberdade do usuario', 'user control and freedom'],
  },
  {
    numero: 4,
    nome: 'Consistência e padrões',
    aliases: ['consistencia e padroes', 'consistency and standards'],
  },
  {
    numero: 5,
    nome: 'Prevenção de erros',
    aliases: ['prevencao de erro', 'error prevention'],
  },
  {
    numero: 6,
    nome: 'Reconhecimento em vez de memorização',
    aliases: ['reconhecimento em vez', 'reconhecimento ao inves', 'rather than recall'],
  },
  {
    numero: 7,
    nome: 'Flexibilidade e eficiência de uso',
    aliases: ['flexibilidade e eficiencia', 'efficiency of use'],
  },
  {
    numero: 8,
    nome: 'Estética e design minimalista',
    aliases: ['estetica e design', 'design minimalista', 'aesthetic and minimalist'],
  },
  {
    numero: 9,
    nome: 'Reconhecer, diagnosticar e recuperar erros',
    aliases: ['diagnosticar', 'recuperar erros', 'recuperacao de erros', 'diagnose, and recover'],
  },
  {
    numero: 10,
    nome: 'Ajuda e documentação',
    aliases: ['ajuda e documentacao', 'help and documentation'],
  },
];

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function notaValida(valor: number): boolean {
  return Number.isFinite(valor) && valor >= 0 && valor <= 10;
}

function notasCompactas(texto: string): number[] | null {
  const normal = normalizar(texto);
  const match = normal.match(/nielsen[^\n]{0,80}?(\d{1,2}(?:\s*[,;|]\s*\d{1,2}){9})/);
  if (!match) return null;
  const nums = match[1].split(/[,;|]/).map((parte) => Number(parte.trim()));
  if (nums.length !== 10 || nums.some((n) => !notaValida(n))) return null;
  return nums;
}

function recorteDaSecao(texto: string): string | null {
  const linhas = texto.split(/\r?\n/);
  let inicio = -1;
  for (let i = 0; i < linhas.length; i += 1) {
    const bruto = linhas[i].trim();
    if (!/^#{1,6}\s/.test(bruto)) continue;
    const normal = normalizar(bruto);
    if (normal.includes('nielsen') || normal.includes('heurist')) {
      inicio = i + 1;
      break;
    }
  }
  if (inicio < 0) return null;
  let fim = linhas.length;
  for (let i = inicio; i < linhas.length; i += 1) {
    if (/^#{1,3}\s/.test(linhas[i].trim())) {
      fim = i;
      break;
    }
  }
  return linhas.slice(inicio, fim).join('\n');
}

function identificar(linha: string): number | null {
  const normal = normalizar(linha);
  let melhor: { numero: number; tamanho: number } | null = null;
  for (const item of HEURISTICAS) {
    for (const alias of item.aliases) {
      if (!normal.includes(alias)) continue;
      if (!melhor || alias.length > melhor.tamanho) {
        melhor = { numero: item.numero, tamanho: alias.length };
      }
    }
  }
  return melhor?.numero ?? null;
}

function extrairNota(linha: string): number | null {
  const normal = normalizar(linha);
  const fracao = normal.match(/(?:^|[^\d])(\d{1,2})(?:[.,](\d))?\s*\/\s*10\b/);
  if (fracao) {
    const nota = Number(`${fracao[1]}.${fracao[2] ?? '0'}`);
    if (notaValida(nota)) return nota;
  }
  const rotulo = normal.match(/(?:nota|placar|score)\s*[:=]?\s*(\d{1,2})(?:[.,](\d))?\b/);
  if (rotulo) {
    const nota = Number(`${rotulo[1]}.${rotulo[2] ?? '0'}`);
    if (notaValida(nota)) return nota;
  }
  const celula = normal.match(/\|\s*(\d{1,2})(?:[.,](\d))?\s*\|?\s*$/);
  if (celula) {
    const nota = Number(`${celula[1]}.${celula[2] ?? '0'}`);
    if (notaValida(nota)) return nota;
  }
  const fim = normal.match(/(?:—|-|:)\s*(\d{1,2})(?:[.,](\d))?\s*$/);
  if (fim) {
    const nota = Number(`${fim[1]}.${fim[2] ?? '0'}`);
    if (notaValida(nota)) return nota;
  }
  return null;
}

function pendentes(): LinhaHeuristica[] {
  return HEURISTICAS.map((item) => ({
    numero: item.numero,
    nome: item.nome,
    nota: null,
  }));
}

export function formatarNota(nota: number): string {
  const texto = Number.isInteger(nota)
    ? String(nota)
    : nota.toFixed(1).replace('.', ',');
  return `${texto}/10`;
}

export function lerPlacarNielsen(markdown: string): LinhaHeuristica[] {
  const linhas = pendentes();
  const compacto = notasCompactas(markdown);
  if (compacto) {
    return linhas.map((linha, indice) => ({ ...linha, nota: compacto[indice] }));
  }

  const secao = recorteDaSecao(markdown);
  const fonte = secao ?? markdown;
  const confiarNumeroSeco = secao !== null;

  for (const bruta of fonte.split(/\r?\n/)) {
    const aparada = bruta.trim();
    if (!aparada || aparada.startsWith('| ---') || aparada.startsWith('|---')) continue;
    let numero = identificar(aparada);
    if (numero === null && confiarNumeroSeco) {
      const prefixo = normalizar(aparada).match(/^\|?\s*(\d{1,2})\b/);
      if (prefixo) {
        const candidato = Number(prefixo[1]);
        if (candidato >= 1 && candidato <= 10) numero = candidato;
      }
    }
    if (numero === null) continue;
    const nota = extrairNota(aparada);
    if (nota === null) continue;
    const destino = linhas.find((linha) => linha.numero === numero);
    if (destino) destino.nota = nota;
  }

  return linhas;
}
