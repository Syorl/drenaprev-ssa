// Apaga e recarrega a demo. Uso: npx tsx db/seed.ts
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pontosDemo, relatosDemo } from '../lib/demo';

const aqui = dirname(fileURLToPath(import.meta.url));

function carregarEnvLocal() {
  const caminho = resolve(aqui, '../.env.local');
  if (!existsSync(caminho)) return;
  for (const linha of readFileSync(caminho, 'utf8').split(/\r?\n/)) {
    const limpa = linha.trim();
    if (!limpa || limpa.startsWith('#')) continue;
    const i = limpa.indexOf('=');
    if (i < 1) continue;
    const chave = limpa.slice(0, i).trim();
    let valor = limpa.slice(i + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    if (!process.env[chave]) process.env[chave] = valor;
  }
}

function sentencas(fonte: string): string[] {
  const semComentario = fonte
    .split('\n')
    .filter((linha) => !linha.trim().startsWith('--'))
    .join('\n');
  return semComentario
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

async function main() {
  carregarEnvLocal();
  if (!process.env.DATABASE_URL?.trim()) {
    console.error('DATABASE_URL vazia. O coordenador precisa criar o .env.local antes do seed.');
    process.exit(1);
  }

  const { sql } = await import('../lib/db');
  if (!sql) {
    console.error('DATABASE_URL vazia. O coordenador precisa criar o .env.local antes do seed.');
    process.exit(1);
  }

  const schema = readFileSync(resolve(aqui, 'schema.sql'), 'utf8');
  for (const sentenca of sentencas(schema)) await sql.query(sentenca);

  const agora = new Date().toISOString();
  const pontos = pontosDemo(agora);
  const relatos = relatosDemo(agora);
  const porId = new Map(pontos.map((p) => [p.id, p]));

  await sql.transaction((txn) => [
    txn`DELETE FROM foto`,
    txn`DELETE FROM rota_item`,
    txn`DELETE FROM rota`,
    txn`DELETE FROM cenario`,
    txn`DELETE FROM relato`,
    txn`DELETE FROM ponto`,
  ]);

  await sql.transaction((txn) =>
    pontos.map(
      (p) => txn`
        INSERT INTO ponto (id, nome, rua, lat, lng, historico, ponto_baixo, ultima_limpeza, reparo_estrutural)
        VALUES (
          ${p.id}, ${p.nome}, ${p.rua}, ${p.lat}, ${p.lng}, ${p.historico},
          ${p.pontoBaixo}, ${p.ultimaLimpeza}, ${p.reparoEstrutural}
        )
      `,
    ),
  );

  await sql.transaction((txn) =>
    relatos.map((r) => {
      const ponto = porId.get(r.pontoId);
      if (!ponto) throw new Error(`Relato ${r.id} sem ponto ${r.pontoId}.`);
      const protocolo = `DP-${String(r.id).padStart(6, '0')}`;
      return txn`
        INSERT INTO relato (
          id, protocolo, tipo, ponto_id, lat, lng, condicao, nivel_agua, status, dispositivo, criado_em
        ) OVERRIDING SYSTEM VALUE VALUES (
          ${r.id}, ${protocolo}, 'boca', ${r.pontoId}, ${ponto.lat}, ${ponto.lng},
          ${r.condicao}, ${null}, ${r.status}, 'carga-demo', ${r.criadoEm}
        )
      `;
    }),
  );

  await sql`SELECT setval(pg_get_serial_sequence('relato', 'id'), (SELECT MAX(id) FROM relato))`;
  console.log(`${pontos.length} pontos`);
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
