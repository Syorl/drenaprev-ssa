'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Condicao, NivelAgua } from '@/lib/tipos';
import {
  mockListaRelatosGestor,
  type RelatoListaGestor,
} from '@/lib/mock';

type Filtro = 'todos' | 'pendentes_foto' | 'validos' | 'invalidados';

const LABEL_CONDICAO: Record<Condicao, string> = {
  areia_entulho: 'Areia / entulho',
  lixo: 'Lixo / folhas',
  obstrucao_total: 'Obstrução total',
  grade_quebrada: 'Grade quebrada',
};

const LABEL_NIVEL: Record<NivelAgua, string> = {
  baixo: 'Nível baixo',
  medio: 'Nível médio',
  alto: 'Nível alto',
};

function formatarDataHora(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function extrairLista(raw: unknown): RelatoListaGestor[] | null {
  if (Array.isArray(raw)) return raw as RelatoListaGestor[];
  if (raw && typeof raw === 'object' && 'relatos' in raw) {
    const arr = (raw as { relatos?: unknown }).relatos;
    if (Array.isArray(arr)) return arr as RelatoListaGestor[];
  }
  return null;
}

export function RelatosGestor({ emDialogo = false }: { emDialogo?: boolean }) {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState<boolean | null>(null);
  const [relatos, setRelatos] = useState<RelatoListaGestor[]>([]);
  const [carregandoLista, setCarregandoLista] = useState<boolean>(false);
  const [fonte, setFonte] = useState<'api' | 'mock'>('api');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [salvandoId, setSalvandoId] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState<{
    tipo: 'ok' | 'erro';
    texto: string;
  } | null>(null);
  const [fotosComErro, setFotosComErro] = useState<Record<number, boolean>>({});
  const [reloadTick, setReloadTick] = useState(0);

  // 1. Verifica sessão de gestor via GET /api/login
  useEffect(() => {
    let ativo = true;
    async function verificar() {
      try {
        const res = await fetch('/api/login', { cache: 'no-store' });
        if (!res.ok) throw new Error('falha');
        const data = (await res.json()) as { gestor?: boolean };
        if (!ativo) return;
        if (!data.gestor) {
          setAutorizado(false);
          router.replace('/login?next=/gestor/relatos');
          return;
        }
        setAutorizado(true);
      } catch {
        if (!ativo) return;
        setAutorizado(false);
        router.replace('/login?next=/gestor/relatos');
      }
    }
    verificar();
    return () => {
      ativo = false;
    };
  }, [router]);

  // 2. Carrega relatos recentes quando autorizado
  useEffect(() => {
    if (!autorizado) return;
    let ativo = true;

    async function carregarRelatos() {
      setCarregandoLista(true);
      try {
        const res = await fetch('/api/relatos?lista=1', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as unknown;
        const lista = extrairLista(json);
        if (!lista) throw new Error('Formato inesperado');
        if (!ativo) return;
        setRelatos(lista);
        setFonte('api');
      } catch {
        if (!ativo) return;
        setRelatos(mockListaRelatosGestor());
        setFonte('mock');
      } finally {
        if (ativo) setCarregandoLista(false);
      }
    }

    carregarRelatos();
    return () => {
      ativo = false;
    };
  }, [autorizado, reloadTick]);

  async function atualizarRelato(
    id: number,
    patch: { status?: 'valido' | 'invalidado'; aprovarFoto?: boolean }
  ) {
    setSalvandoId(id);
    setMensagem(null);

    if (fonte === 'mock') {
      // Enquanto GET /api/relatos?lista=1 ainda não está no ar, os IDs do mock não existem no banco
      setRelatos((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: patch.status ?? r.status,
                fotoAprovada:
                  typeof patch.aprovarFoto === 'boolean'
                    ? patch.aprovarFoto
                    : r.fotoAprovada,
              }
            : r
        )
      );
      setMensagem({
        tipo: 'ok',
        texto:
          'Alteração aplicada na lista simulada (aguardando GET /api/relatos?lista=1).',
      });
      setSalvandoId(null);
      return;
    }

    try {
      const res = await fetch(`/api/relatos/id/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });

      if (res.status === 401 || res.status === 403) {
        router.replace('/login?next=/gestor/relatos');
        return;
      }

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { erro?: string };
        throw new Error(body.erro || `Erro ao salvar (HTTP ${res.status})`);
      }

      const atualizado = (await res.json()) as {
        status?: 'valido' | 'invalidado';
        fotoAprovada?: boolean;
      };

      setRelatos((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: atualizado.status ?? patch.status ?? r.status,
                fotoAprovada:
                  typeof atualizado.fotoAprovada === 'boolean'
                    ? atualizado.fotoAprovada
                    : typeof patch.aprovarFoto === 'boolean'
                      ? patch.aprovarFoto
                      : r.fotoAprovada,
              }
            : r
        )
      );
      setMensagem({ tipo: 'ok', texto: 'Alteração salva no servidor.' });
    } catch (err) {
      setMensagem({
        tipo: 'erro',
        texto:
          err instanceof Error
            ? `Erro: ${err.message}`
            : 'Não foi possível salvar a alteração no servidor.',
      });
    } finally {
      setSalvandoId(null);
    }
  }

  async function handleSair() {
    await fetch('/api/login', { method: 'DELETE' });
    router.push('/');
    router.refresh();
  }

  const filtrados = relatos.filter((r) => {
    if (filtro === 'validos') return r.status === 'valido';
    if (filtro === 'invalidados') return r.status === 'invalidado';
    if (filtro === 'pendentes_foto') return Boolean(r.fotoId) && !r.fotoAprovada;
    return true;
  });

  const totalValidos = relatos.filter((r) => r.status === 'valido').length;
  const totalInvalidados = relatos.filter(
    (r) => r.status === 'invalidado'
  ).length;
  const totalFotosPendentes = relatos.filter(
    (r) => Boolean(r.fotoId) && !r.fotoAprovada
  ).length;

  return (
    <div className={`cidadao-page${emDialogo ? ' em-dialogo' : ''}`}>
      {!emDialogo && (
      <div className="faixa-simulado">
        <span className="faixa-simulado-tag">
          <span className="faixa-simulado-dot" />
          Dados simulados — piloto Calçada
        </span>
        <span className="faixa-simulado-sub">
          Triagem do gestor ·{' '}
          {fonte === 'mock'
            ? 'lista simulada (aguardando GET /api/relatos?lista=1)'
            : 'conectado ao banco'}
        </span>
      </div>
      )}

      {!emDialogo && (
      <header className="gestor-header">
        <div className="gestor-brand">
          <div className="gestor-logo" aria-hidden="true">
            DP
          </div>
          <div>
            <h1>Triagem de Relatos</h1>
            <p>
              Validação e aprovação de fotos antes de exibição pública ·
              Calçada
            </p>
          </div>
        </div>

        <nav className="gestor-nav" aria-label="Navegação do gestor">
          <Link href="/" className="btn-nav">
            ← Mapa do gestor
          </Link>
          <button
            type="button"
            className="btn-nav"
            onClick={() => setReloadTick((n) => n + 1)}
            disabled={carregandoLista}
          >
            Atualizar
          </button>
          <button
            type="button"
            className="btn-nav btn-nav-discreto"
            onClick={handleSair}
          >
            Sair
          </button>
        </nav>
      </header>
      )}

      <main className="triagem-container">
        {autorizado === null ? (
          <div className="esqueleto-lista" aria-busy="true" aria-label="Verificando acesso">
            <div className="esqueleto esqueleto-linha" />
            <div className="esqueleto esqueleto-card" />
            <div className="esqueleto esqueleto-card" />
          </div>
        ) : !autorizado ? (
          <div className="cidadao-card">
            <p style={{ fontWeight: 700 }}>
              Acesso restrito ao gestor. Redirecionando para o login...
            </p>
            <Link href="/login?next=/gestor/relatos" className="btn-primario">
              Ir para login do gestor
            </Link>
          </div>
        ) : (
          <>
            {/* Filtros e resumo */}
            <div className="triagem-filtros" role="tablist">
              <button
                type="button"
                className={`triagem-tab${filtro === 'todos' ? ' ativo' : ''}`}
                onClick={() => setFiltro('todos')}
              >
                Todos ({relatos.length})
              </button>
              <button
                type="button"
                className={`triagem-tab${
                  filtro === 'pendentes_foto' ? ' ativo' : ''
                }`}
                onClick={() => setFiltro('pendentes_foto')}
              >
                Fotos pendentes ({totalFotosPendentes})
              </button>
              <button
                type="button"
                className={`triagem-tab${filtro === 'validos' ? ' ativo' : ''}`}
                onClick={() => setFiltro('validos')}
              >
                Válidos ({totalValidos})
              </button>
              <button
                type="button"
                className={`triagem-tab${
                  filtro === 'invalidados' ? ' ativo' : ''
                }`}
                onClick={() => setFiltro('invalidados')}
              >
                Invalidados ({totalInvalidados})
              </button>
            </div>

            {mensagem?.tipo === 'erro' && (
              <div className="estado-erro" role="alert">
                <p>{mensagem.texto}</p>
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => {
                    setMensagem(null);
                    setReloadTick((n) => n + 1);
                  }}
                >
                  Tentar de novo
                </button>
              </div>
            )}

            {carregandoLista ? (
              <div
                className="esqueleto-lista"
                aria-busy="true"
                aria-label="Carregando relatos"
              >
                <div className="esqueleto esqueleto-card" />
                <div className="esqueleto esqueleto-card" />
                <div className="esqueleto esqueleto-card" />
              </div>
            ) : filtrados.length === 0 ? (
              <div className="estado-vazio">
                <p>
                  {filtro === 'todos'
                    ? 'Nenhum relato recebido ainda na Calçada.'
                    : 'Nenhum relato encontrado neste filtro.'}
                </p>
                {filtro === 'todos' ? (
                  <Link href="/relatar" className="btn-primario">
                    Enviar relato
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setFiltro('todos')}
                  >
                    Ver todos os relatos
                  </button>
                )}
              </div>
            ) : (
              <div className="triagem-grid">
                {filtrados.map((r) => {
                  const ocupado = salvandoId === r.id;
                  const semFotoReal = !r.fotoId || fotosComErro[r.id];

                  return (
                    <article
                      key={r.id}
                      className={`triagem-card${
                        r.status === 'invalidado' ? ' invalidado' : ''
                      }`}
                    >
                      <div className="triagem-foto-wrap">
                        {!semFotoReal ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/fotos/${r.fotoId}`}
                            alt={`Foto do relato ${r.protocolo}`}
                            className="triagem-foto"
                            onError={() =>
                              setFotosComErro((prev) => ({
                                ...prev,
                                [r.id]: true,
                              }))
                            }
                          />
                        ) : (
                          <div className="triagem-foto-placeholder">
                            <span>
                              {r.fotoId
                                ? `Foto #${r.fotoId} indisponível`
                                : fonte === 'mock'
                                  ? 'Foto simulada (mock)'
                                  : 'Sem foto anexada'}
                            </span>
                          </div>
                        )}

                        <span
                          className={`triagem-foto-badge${
                            r.fotoId && r.fotoAprovada ? ' aprovada' : ''
                          }`}
                        >
                          {!r.fotoId
                            ? 'Sem foto'
                            : r.fotoAprovada
                              ? 'Foto pública'
                              : 'Oculta ao público'}
                        </span>
                      </div>

                      <div className="triagem-card-body">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <Link
                            href={`/protocolo/${r.protocolo}`}
                            style={{
                              fontFamily: 'var(--font-geist-mono), monospace',
                              fontWeight: 900,
                              fontSize: '0.95rem',
                              color: '#1d4ed8',
                              textDecoration: 'underline',
                            }}
                          >
                            {r.protocolo}
                          </Link>

                          <span
                            className={`badge-cor ${
                              r.status === 'valido' ? 'controlado' : 'critico'
                            }`}
                          >
                            {r.status === 'valido' ? 'Válido' : 'Invalidado'}
                          </span>
                        </div>

                        <div className="triagem-info">
                          <div>
                            <strong>Tipo:</strong>{' '}
                            {r.tipo === 'boca' ? 'Boca de lobo' : 'Rua alagada'}
                          </div>
                          <div>
                            <strong>
                              {r.tipo === 'boca' ? 'Condição:' : 'Água:'}
                            </strong>{' '}
                            {r.tipo === 'boca'
                              ? r.condicao
                                ? LABEL_CONDICAO[r.condicao]
                                : '—'
                              : r.nivelAgua
                                ? LABEL_NIVEL[r.nivelAgua]
                                : '—'}
                          </div>
                          <div>
                            <strong>Ponto:</strong>{' '}
                            {r.pontoId ? `Ponto #${r.pontoId}` : 'Sem vínculo'}
                          </div>
                          <div>
                            <strong>Enviado:</strong>{' '}
                            {formatarDataHora(r.criadoEm)}
                          </div>
                        </div>

                        <div className="triagem-acoes">
                          <button
                            type="button"
                            className="btn-acao btn-acao-validar"
                            disabled={ocupado || r.status === 'valido'}
                            onClick={() =>
                              atualizarRelato(r.id, { status: 'valido' })
                            }
                          >
                            Validar
                          </button>

                          <button
                            type="button"
                            className="btn-acao btn-acao-invalidar"
                            disabled={ocupado || r.status === 'invalidado'}
                            onClick={() =>
                              atualizarRelato(r.id, { status: 'invalidado' })
                            }
                          >
                            Invalidar
                          </button>

                          <button
                            type="button"
                            className={`btn-acao ${
                              !r.fotoId || r.fotoAprovada
                                ? 'btn-acao-neutra'
                                : 'btn-acao-aprovar'
                            }`}
                            disabled={ocupado || !r.fotoId}
                            onClick={() =>
                              atualizarRelato(r.id, {
                                aprovarFoto: !r.fotoAprovada,
                              })
                            }
                          >
                            {!r.fotoId
                              ? 'Sem foto anexada'
                              : r.fotoAprovada
                                ? 'Ocultar foto'
                                : 'Aprovar foto'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
      {mensagem?.tipo === 'ok' && (
        <div className="snackbar snackbar-ok" role="status">
          {mensagem.texto}
        </div>
      )}
    </div>
  );
}
