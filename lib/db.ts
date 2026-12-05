// Persistência Neon. Sem DATABASE_URL, a demo fica em memória no processo.
import { randomInt } from 'node:crypto';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { pontosDemo, relatosDemo } from './demo';
import type { Condicao, Historico, NivelAgua, Ponto, RelatoBoca } from './tipos';

export type TipoRelato = 'boca' | 'rua';
export type StatusRelato = 'valido' | 'invalidado';

export interface RelatoRua {
  id: number;
  lat: number;
  lng: number;
  criadoEm: string;
  status: StatusRelato;
}

/** Linha da triagem do gestor. A foto é a mais recente do relato, se houver. */
export interface RelatoLista {
  id: number;
  protocolo: string;
  tipo: TipoRelato;
  condicao: Condicao | null;
  nivelAgua: NivelAgua | null;
  status: StatusRelato;
  criadoEm: string;
  fotoId: number | null;
  fotoAprovada: boolean;
  pontoId: number | null;
}

export interface RelatoPublico {
  id: number;
  protocolo: string;
  tipo: TipoRelato;
  status: StatusRelato;
  criadoEm: string;
  fotoAprovada: boolean;
}

export interface FotoBytes {
  id: number;
  mime: string;
  dados: Buffer;
  aprovada: boolean;
}

export interface NovoRelato {
  tipo: TipoRelato;
  lat: number;
  lng: number;
  pontoId: number | null;
  condicao: Condicao | null;
  nivelAgua: NivelAgua | null;
  dispositivo: string;
  criadoEm: string;
  foto: { mime: string; dados: Buffer };
}

const url = process.env.DATABASE_URL?.trim() ?? '';

/** Cliente HTTP do Neon. Null quando DATABASE_URL está vazia. */
export const sql: NeonQueryFunction<false, false> | null = url ? neon(url) : null;

export const usandoMemoria = sql === null;

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface MemRelato {
  id: number;
  protocolo: string;
  tipo: TipoRelato;
  pontoId: number | null;
  lat: number;
  lng: number;
  condicao: Condicao | null;
  nivelAgua: NivelAgua | null;
  status: StatusRelato;
  dispositivo: string | null;
  criadoEm: string;
}

interface MemFoto {
  id: number;
  relatoId: number;
  mime: string;
  dados: Buffer;
  momento: 'antes' | 'depois';
  aprovada: boolean;
}

interface Memoria {
  relatos: MemRelato[];
  fotos: MemFoto[];
  proximoRelato: number;
  proximaFoto: number;
}

const CHAVE = '__drenaprevMemoria';

function memoria(): Memoria {
  const g = globalThis as typeof globalThis & { [CHAVE]?: Memoria };
  if (!g[CHAVE]) g[CHAVE] = { relatos: [], fotos: [], proximoRelato: 10_000, proximaFoto: 1 };
  return g[CHAVE];
}

function iso(valor: unknown): string {
  if (valor instanceof Date) return valor.toISOString();
  const texto = String(valor);
  const ms = Date.parse(texto);
  return Number.isNaN(ms) ? texto : new Date(ms).toISOString();
}

function paraBool(valor: unknown): boolean {
  if (typeof valor === 'boolean') return valor;
  return valor === 't' || valor === 'true' || valor === '1' || valor === 1;
}

function paraBuffer(valor: unknown): Buffer {
  if (Buffer.isBuffer(valor)) return valor;
  if (valor instanceof Uint8Array) return Buffer.from(valor);
  if (typeof valor === 'string') {
    if (valor.startsWith('\\x')) return Buffer.from(valor.slice(2), 'hex');
    return Buffer.from(valor, 'base64');
  }
  throw new Error('Formato de foto desconhecido.');
}

function agoraDemo(): string {
  return new Date().toISOString();
}

/** Meia-noite no fuso da Bahia (UTC−3, sem horário de verão). */
export function inicioDoDiaBahia(agora: Date): string {
  const bahia = new Date(agora.getTime() - 3 * 60 * 60 * 1000);
  return new Date(Date.UTC(bahia.getUTCFullYear(), bahia.getUTCMonth(), bahia.getUTCDate(), 3, 0, 0)).toISOString();
}

export function novoProtocolo(): string {
  let codigo = 'DP-';
  for (let i = 0; i < 6; i++) codigo += ALFABETO[randomInt(ALFABETO.length)];
  return codigo;
}

interface LinhaPonto {
  id: number;
  nome: string;
  rua: string;
  lat: number | string;
  lng: number | string;
  historico: Historico;
  ponto_baixo: unknown;
  ultima_limpeza: unknown;
  reparo_estrutural: unknown;
}

function paraPonto(linha: LinhaPonto): Ponto {
  return {
    id: Number(linha.id),
    nome: linha.nome,
    rua: linha.rua,
    lat: Number(linha.lat),
    lng: Number(linha.lng),
    historico: linha.historico,
    pontoBaixo: paraBool(linha.ponto_baixo),
    ultimaLimpeza: iso(linha.ultima_limpeza),
    reparoEstrutural: paraBool(linha.reparo_estrutural),
  };
}

export async function listarPontos(agora = agoraDemo()): Promise<Ponto[]> {
  if (!sql) return pontosDemo(agora);
  const linhas = await sql`
    SELECT id, nome, rua, lat, lng, historico, ponto_baixo, ultima_limpeza, reparo_estrutural
    FROM ponto
    ORDER BY id
  `;
  return (linhas as LinhaPonto[]).map(paraPonto);
}

interface LinhaBoca {
  id: number;
  ponto_id: number;
  condicao: Condicao;
  criado_em: unknown;
  status: StatusRelato;
}

export async function listarRelatosBoca(agora = agoraDemo()): Promise<RelatoBoca[]> {
  if (!sql) {
    const base = relatosDemo(agora);
    const extras = memoria()
      .relatos.filter((r) => r.tipo === 'boca' && r.pontoId != null && r.condicao != null)
      .map((r) => ({
        id: r.id,
        pontoId: r.pontoId as number,
        condicao: r.condicao as Condicao,
        criadoEm: r.criadoEm,
        status: r.status,
      }));
    return [...base, ...extras];
  }
  const linhas = await sql`
    SELECT id, ponto_id, condicao, criado_em, status
    FROM relato
    WHERE tipo = 'boca' AND ponto_id IS NOT NULL AND condicao IS NOT NULL
    ORDER BY id
  `;
  return (linhas as LinhaBoca[]).map((r) => ({
    id: Number(r.id),
    pontoId: Number(r.ponto_id),
    condicao: r.condicao,
    criadoEm: iso(r.criado_em),
    status: r.status,
  }));
}

interface LinhaRua {
  id: number;
  lat: number | string;
  lng: number | string;
  criado_em: unknown;
  status: StatusRelato;
}

export async function listarRelatosRua(desde: string): Promise<RelatoRua[]> {
  if (!sql) {
    return memoria()
      .relatos.filter((r) => r.tipo === 'rua' && r.criadoEm >= desde)
      .map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, criadoEm: r.criadoEm, status: r.status }));
  }
  const linhas = await sql`
    SELECT id, lat, lng, criado_em, status
    FROM relato
    WHERE tipo = 'rua' AND criado_em >= ${desde}
    ORDER BY id
  `;
  return (linhas as LinhaRua[]).map((r) => ({
    id: Number(r.id),
    lat: Number(r.lat),
    lng: Number(r.lng),
    criadoEm: iso(r.criado_em),
    status: r.status,
  }));
}

function paraNumeroOuNull(valor: unknown): number | null {
  if (valor == null || valor === '') return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

interface LinhaLista {
  id: number;
  protocolo: string;
  tipo: TipoRelato;
  condicao: Condicao | null;
  nivel_agua: NivelAgua | null;
  status: StatusRelato;
  criado_em: unknown;
  ponto_id: number | null;
  foto_id: number | null;
  foto_aprovada: unknown;
}

function paraLista(linha: LinhaLista): RelatoLista {
  return {
    id: Number(linha.id),
    protocolo: linha.protocolo,
    tipo: linha.tipo,
    condicao: linha.condicao,
    nivelAgua: linha.nivel_agua,
    status: linha.status,
    criadoEm: iso(linha.criado_em),
    fotoId: paraNumeroOuNull(linha.foto_id),
    fotoAprovada: linha.foto_aprovada == null ? false : paraBool(linha.foto_aprovada),
    pontoId: paraNumeroOuNull(linha.ponto_id),
  };
}

/** Os relatos mais recentes, no máximo `limite`. */
export async function listarRelatosRecentes(limite = 50): Promise<RelatoLista[]> {
  const teto = Math.min(50, Math.max(1, limite));
  if (!sql) {
    const mem = memoria();
    return [...mem.relatos]
      .sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : a.criadoEm > b.criadoEm ? -1 : b.id - a.id))
      .slice(0, teto)
      .map((r) => {
        const foto = mem.fotos.filter((f) => f.relatoId === r.id).sort((a, b) => b.id - a.id)[0];
        return {
          id: r.id,
          protocolo: r.protocolo,
          tipo: r.tipo,
          condicao: r.condicao,
          nivelAgua: r.nivelAgua,
          status: r.status,
          criadoEm: r.criadoEm,
          fotoId: foto?.id ?? null,
          fotoAprovada: foto?.aprovada ?? false,
          pontoId: r.pontoId,
        };
      });
  }
  const linhas = await sql`
    SELECT r.id, r.protocolo, r.tipo, r.condicao, r.nivel_agua, r.status, r.criado_em, r.ponto_id,
           f.id AS foto_id, f.aprovada AS foto_aprovada
    FROM relato r
    LEFT JOIN LATERAL (
      SELECT id, aprovada FROM foto WHERE relato_id = r.id ORDER BY id DESC LIMIT 1
    ) f ON true
    ORDER BY r.criado_em DESC, r.id DESC
    LIMIT ${teto}
  `;
  return (linhas as LinhaLista[]).map(paraLista);
}

export async function dispositivoJaConfirmou(dispositivo: string, pontoId: number, desde: string): Promise<boolean> {
  if (!sql) {
    return memoria().relatos.some(
      (r) => r.tipo === 'boca' && r.dispositivo === dispositivo && r.pontoId === pontoId && r.criadoEm >= desde,
    );
  }
  const linhas = await sql`
    SELECT id FROM relato
    WHERE tipo = 'boca' AND dispositivo = ${dispositivo} AND ponto_id = ${pontoId} AND criado_em >= ${desde}
    LIMIT 1
  `;
  return linhas.length > 0;
}

function publicoDe(relato: MemRelato, fotos: MemFoto[]): RelatoPublico {
  return {
    id: relato.id,
    protocolo: relato.protocolo,
    tipo: relato.tipo,
    status: relato.status,
    criadoEm: relato.criadoEm,
    fotoAprovada: fotos.some((f) => f.relatoId === relato.id && f.aprovada),
  };
}

interface LinhaPublica {
  id: number;
  protocolo: string;
  tipo: TipoRelato;
  status: StatusRelato;
  criado_em: unknown;
  foto_aprovada: unknown;
}

function paraPublico(linha: LinhaPublica): RelatoPublico {
  return {
    id: Number(linha.id),
    protocolo: linha.protocolo,
    tipo: linha.tipo,
    status: linha.status,
    criadoEm: iso(linha.criado_em),
    fotoAprovada: paraBool(linha.foto_aprovada),
  };
}

async function buscarLinha(where: 'id' | 'protocolo', valor: number | string): Promise<RelatoPublico | null> {
  if (!sql) return null;
  const linhas =
    where === 'id'
      ? await sql`
          SELECT r.id, r.protocolo, r.tipo, r.status, r.criado_em,
                 COALESCE(bool_or(f.aprovada), false) AS foto_aprovada
          FROM relato r
          LEFT JOIN foto f ON f.relato_id = r.id
          WHERE r.id = ${valor as number}
          GROUP BY r.id
        `
      : await sql`
          SELECT r.id, r.protocolo, r.tipo, r.status, r.criado_em,
                 COALESCE(bool_or(f.aprovada), false) AS foto_aprovada
          FROM relato r
          LEFT JOIN foto f ON f.relato_id = r.id
          WHERE r.protocolo = ${valor as string}
          GROUP BY r.id
        `;
  const linha = (linhas as LinhaPublica[])[0];
  return linha ? paraPublico(linha) : null;
}

export async function buscarRelatoPorProtocolo(protocolo: string): Promise<RelatoPublico | null> {
  if (!sql) {
    const mem = memoria();
    const relato = mem.relatos.find((r) => r.protocolo === protocolo);
    return relato ? publicoDe(relato, mem.fotos) : null;
  }
  return buscarLinha('protocolo', protocolo);
}

function codigoUnico(erro: unknown): boolean {
  return typeof erro === 'object' && erro !== null && 'code' in erro && (erro as { code?: string }).code === '23505';
}

export async function criarRelato(dados: NovoRelato): Promise<{ id: number; protocolo: string }> {
  const foto = { mime: dados.foto.mime, dados: Buffer.from(dados.foto.dados) };
  if (!sql) {
    const mem = memoria();
    const id = mem.proximoRelato++;
    let protocolo = novoProtocolo();
    while (mem.relatos.some((r) => r.protocolo === protocolo)) protocolo = novoProtocolo();
    mem.relatos.push({
      id,
      protocolo,
      tipo: dados.tipo,
      pontoId: dados.pontoId,
      lat: dados.lat,
      lng: dados.lng,
      condicao: dados.condicao,
      nivelAgua: dados.nivelAgua,
      status: 'valido',
      dispositivo: dados.dispositivo,
      criadoEm: dados.criadoEm,
    });
    mem.fotos.push({
      id: mem.proximaFoto++,
      relatoId: id,
      mime: foto.mime,
      dados: foto.dados,
      momento: 'antes',
      aprovada: false,
    });
    return { id, protocolo };
  }

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const protocolo = novoProtocolo();
    try {
      const criados = await sql`
        WITH novo AS (
          INSERT INTO relato (
            protocolo, tipo, ponto_id, lat, lng, condicao, nivel_agua, status, dispositivo, criado_em
          ) VALUES (
            ${protocolo}, ${dados.tipo}, ${dados.pontoId}, ${dados.lat}, ${dados.lng},
            ${dados.condicao}, ${dados.nivelAgua}, 'valido', ${dados.dispositivo}, ${dados.criadoEm}
          )
          RETURNING id
        )
        INSERT INTO foto (relato_id, mime, dados, momento, aprovada)
        SELECT novo.id, ${foto.mime}, ${foto.dados}, 'antes', false FROM novo
        RETURNING relato_id
      `;
      const id = Number((criados as { relato_id: number }[])[0]?.relato_id);
      if (!id) throw new Error('Não foi possível gravar o relato.');
      return { id, protocolo };
    } catch (erro) {
      if (codigoUnico(erro) && tentativa < 4) continue;
      throw erro;
    }
  }
  throw new Error('Não foi possível gerar um protocolo.');
}

export async function atualizarRelato(
  id: number,
  patch: { status?: StatusRelato; aprovarFoto?: boolean },
): Promise<RelatoPublico | null> {
  if (!sql) {
    const mem = memoria();
    const relato = mem.relatos.find((r) => r.id === id);
    if (!relato) return null;
    if (patch.status) relato.status = patch.status;
    if (patch.aprovarFoto !== undefined) {
      for (const foto of mem.fotos) {
        if (foto.relatoId === id) foto.aprovada = patch.aprovarFoto;
      }
    }
    return publicoDe(relato, mem.fotos);
  }

  const existe = await sql`SELECT id FROM relato WHERE id = ${id} LIMIT 1`;
  if (existe.length === 0) return null;
  if (patch.status) await sql`UPDATE relato SET status = ${patch.status} WHERE id = ${id}`;
  if (patch.aprovarFoto !== undefined) {
    await sql`UPDATE foto SET aprovada = ${patch.aprovarFoto} WHERE relato_id = ${id}`;
  }
  return buscarLinha('id', id);
}

export async function buscarFoto(id: number): Promise<FotoBytes | null> {
  if (!sql) {
    const foto = memoria().fotos.find((f) => f.id === id);
    return foto ? { id: foto.id, mime: foto.mime, dados: foto.dados, aprovada: foto.aprovada } : null;
  }
  const linhas = await sql`SELECT id, mime, dados, aprovada FROM foto WHERE id = ${id} LIMIT 1`;
  const linha = (linhas as { id: number; mime: string; dados: unknown; aprovada: unknown }[])[0];
  if (!linha) return null;
  return { id: Number(linha.id), mime: linha.mime, dados: paraBuffer(linha.dados), aprovada: paraBool(linha.aprovada) };
}
