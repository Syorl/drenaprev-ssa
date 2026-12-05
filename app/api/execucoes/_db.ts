// Fechamento do ponto e contagens que lib/db.ts ainda não expõe.
import { relatosDemo } from '@/lib/demo';
import { listarPontos, sql } from '@/lib/db';
import type { Ponto } from '@/lib/tipos';

export interface FotoDepois {
  pontoId: number;
  mime: string;
  dados: Buffer;
  justificativa: string | null;
  /** Foto de equipe só fica pública se quem fechou é o gestor. */
  aprovada: boolean;
  fechadaEm: string;
}

export interface Contagens {
  relatosRecebidos: number;
  relatosValidados: number;
}

let schemaPronto: Promise<void> | null = null;

function iso(valor: unknown): string {
  if (valor instanceof Date) return valor.toISOString();
  const texto = String(valor);
  const ms = Date.parse(texto);
  return Number.isNaN(ms) ? texto : new Date(ms).toISOString();
}

function tabelaAusente(erro: unknown): boolean {
  if (typeof erro === 'object' && erro !== null && 'code' in erro && (erro as { code?: string }).code === '42P01') {
    return true;
  }
  const msg = erro instanceof Error ? erro.message : String(erro);
  return /does not exist/i.test(msg);
}

/** Colunas da foto do depois. O schema base não liga a foto ao ponto. */
export function garantirColunasFoto(): Promise<void> {
  if (!sql) return Promise.resolve();
  if (!schemaPronto) {
    const cliente = sql;
    schemaPronto = (async () => {
      await cliente`ALTER TABLE foto ADD COLUMN IF NOT EXISTS ponto_id integer REFERENCES ponto (id)`;
      await cliente`ALTER TABLE foto ADD COLUMN IF NOT EXISTS justificativa text`;
      await cliente`CREATE INDEX IF NOT EXISTS foto_ponto_idx ON foto (ponto_id)`;
    })().catch((erro: unknown) => {
      schemaPronto = null;
      throw erro;
    });
  }
  return schemaPronto;
}

export async function buscarPonto(id: number): Promise<Ponto | null> {
  const pontos = await listarPontos();
  return pontos.find((p) => p.id === id) ?? null;
}

export async function fecharPonto(foto: FotoDepois): Promise<{ ultimaLimpeza: string }> {
  if (!sql) throw new Error('SEM_BANCO');
  await garantirColunasFoto();
  const linhas = await sql`
    WITH foto_nova AS (
      INSERT INTO foto (ponto_id, mime, dados, momento, aprovada, justificativa)
      VALUES (
        ${foto.pontoId}, ${foto.mime}, ${foto.dados}, 'depois', ${foto.aprovada}, ${foto.justificativa}
      )
      RETURNING id
    )
    UPDATE ponto AS p
    SET ultima_limpeza = ${foto.fechadaEm}
    FROM foto_nova
    WHERE p.id = ${foto.pontoId}
    RETURNING p.ultima_limpeza
  `;
  const linha = (linhas as { ultima_limpeza: unknown }[])[0];
  if (!linha) throw new Error('Ponto não encontrado na hora de gravar.');
  return { ultimaLimpeza: iso(linha.ultima_limpeza) };
}

export async function contarRelatos(): Promise<Contagens> {
  if (!sql) {
    const relatos = relatosDemo(new Date().toISOString());
    return {
      relatosRecebidos: relatos.length,
      relatosValidados: relatos.filter((r) => r.status === 'valido').length,
    };
  }
  try {
    const totais = await sql`
      SELECT
        (SELECT count(*)::int FROM relato) AS recebidos,
        (SELECT count(*)::int FROM relato WHERE status = 'valido') AS validados
    `;
    const total = (totais as { recebidos: number; validados: number }[])[0];
    return {
      relatosRecebidos: Number(total?.recebidos ?? 0),
      relatosValidados: Number(total?.validados ?? 0),
    };
  } catch (erro) {
    if (!tabelaAusente(erro)) throw erro;
    return { relatosRecebidos: 0, relatosValidados: 0 };
  }
}
