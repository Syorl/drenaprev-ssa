'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type {
  Cor,
  Historico,
  PontoAvaliado,
  RespostaPontos,
  RespostaPrevisao,
  ResultadoRota,
} from '@/lib/tipos';
import {
  derivarIndicadoresDeDadosReais,
  type IndicadoresRelatorio,
} from '@/lib/mock-campo';
import styles from './RelatorioImprimivel.module.css';

const LABEL_COR: Record<Cor, string> = {
  critico: 'Crítico',
  atencao: 'Atenção',
  controlado: 'Controlado',
  reparo: 'Reparo estrutural',
};

const LABEL_HISTORICO: Record<Historico, string> = {
  sem: 'Sem registro',
  eventual: 'Eventual',
  recorrente: 'Recorrente',
  cronico: 'Crônico',
};

function clampChuva(valor: string | null, fallback = 40): number {
  if (valor === null || valor === '') return fallback;
  const n = Number(valor);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(80, Math.round(n)));
}

function clampEquipes(valor: string | null, fallback = 1): number {
  if (valor === null || valor === '') return fallback;
  const n = Number(valor);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(3, Math.round(n)));
}

function parseMare(valor: string | null): boolean {
  return valor === '1' || valor === 'true' || valor === 'sim';
}

function formatarDataCurta(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function formatarDataHoraAgora(data: Date): string {
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function classeStatusCor(cor: Cor): string {
  switch (cor) {
    case 'critico':
      return styles.statusCritico;
    case 'atencao':
      return styles.statusAtencao;
    case 'controlado':
      return styles.statusControlado;
    case 'reparo':
      return styles.statusReparo;
  }
}

function classeCabecalhoEquipe(equipe: number): string {
  if (equipe === 1) return styles.equipe1;
  if (equipe === 2) return styles.equipe2;
  return styles.equipe3;
}

function normalizarIndicadores(raw: unknown): IndicadoresRelatorio | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const num = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? v : null;

  const criticos = num(o.criticos);
  const cobertos = num(o.cobertos);
  const descobertos = num(o.descobertos);
  const limposNoCiclo = num(o.limposNoCiclo);
  const relatosRecebidos = num(o.relatosRecebidos);
  const relatosValidados = num(o.relatosValidados);
  const fotosRuaAlagada = num(o.fotosRuaAlagada);

  if (
    criticos === null ||
    cobertos === null ||
    descobertos === null ||
    limposNoCiclo === null ||
    relatosRecebidos === null ||
    relatosValidados === null ||
    fotosRuaAlagada === null
  ) {
    return null;
  }

  const previsaoMm =
    o.previsaoMm === null
      ? null
      : typeof o.previsaoMm === 'number' && Number.isFinite(o.previsaoMm)
        ? o.previsaoMm
        : null;

  return {
    criticos,
    cobertos,
    descobertos,
    limposNoCiclo,
    relatosRecebidos,
    relatosValidados,
    fotosRuaAlagada,
    previsaoMm,
  };
}

export function RelatorioImprimivel() {
  const searchParams = useSearchParams();

  const [chuva, setChuva] = useState<number>(() =>
    clampChuva(searchParams.get('chuva'), 40)
  );
  const [equipes, setEquipes] = useState<number>(() =>
    clampEquipes(searchParams.get('equipes'), 1)
  );
  const [mareAlta, setMareAlta] = useState<boolean>(() =>
    parseMare(searchParams.get('mare'))
  );

  const [dataHoraEmissao, setDataHoraEmissao] = useState<string>('');
  const [previsaoRealMm, setPrevisaoRealMm] = useState<number | null>(null);

  const [indicadores, setIndicadores] = useState<IndicadoresRelatorio | null>(
    null
  );
  const [pontos, setPontos] = useState<PontoAvaliado[]>([]);
  const [resultadoRota, setResultadoRota] = useState<ResultadoRota | null>(
    null
  );
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [indicadoresEmFallback, setIndicadoresEmFallback] = useState(false);

  // Recarrega ao voltar o foco para refletir novos relatos ou fechamentos
  useEffect(() => {
    const onFocus = () => setReloadTick((n) => n + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  // Busca previsão real de hoje (GET /api/previsao) para o botão de atalho e fallback
  useEffect(() => {
    let ativo = true;
    async function buscarPrevisao() {
      try {
        const res = await fetch('/api/previsao', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as RespostaPrevisao;
        if (ativo && typeof data.mm === 'number') {
          setPrevisaoRealMm(Math.round(data.mm));
        }
      } catch {
        // segue sem previsão real
      }
    }
    void buscarPrevisao();
    return () => {
      ativo = false;
    };
  }, []);

  // Consome GET /api/pontos e POST /api/rotas reais (+ GET /api/indicadores com fallback temporário)
  useEffect(() => {
    const controller = new AbortController();
    let ativo = true;

    async function carregarRelatorio() {
      try {
        const [resPontos, resRotas, resIndicadores] = await Promise.all([
          fetch(`/api/pontos?chuva=${chuva}&mare=${mareAlta ? 1 : 0}`, {
            cache: 'no-store',
            signal: controller.signal,
          }),
          fetch('/api/rotas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chuva, mare: mareAlta, equipes }),
            cache: 'no-store',
            signal: controller.signal,
          }),
          fetch(
            `/api/indicadores?chuva=${chuva}&equipes=${equipes}&mare=${mareAlta ? 1 : 0}`,
            {
              cache: 'no-store',
              signal: controller.signal,
            }
          ).catch(() => null),
        ]);

        if (!resPontos.ok || !resRotas.ok) {
          throw new Error(
            `Falha ao consultar API (pontos: ${resPontos.status}, rotas: ${resRotas.status})`
          );
        }

        const [jsonPontos, jsonRotas] = (await Promise.all([
          resPontos.json(),
          resRotas.json(),
        ])) as [RespostaPontos, ResultadoRota];

        let indicadoresFinal: IndicadoresRelatorio | null = null;
        let usouFallbackIndicadores = false;

        if (resIndicadores && resIndicadores.ok) {
          const jsonInd = (await resIndicadores
            .json()
            .catch(() => null)) as unknown;
          indicadoresFinal = normalizarIndicadores(jsonInd);
        }

        if (!indicadoresFinal) {
          usouFallbackIndicadores = true;
          indicadoresFinal = derivarIndicadoresDeDadosReais(
            jsonPontos,
            jsonRotas,
            previsaoRealMm
          );
        }

        if (!ativo) return;

        setErroCarga(null);
        setDataHoraEmissao(formatarDataHoraAgora(new Date()));
        setPontos(jsonPontos.pontos);
        setResultadoRota(jsonRotas);
        setIndicadores(indicadoresFinal);
        setIndicadoresEmFallback(usouFallbackIndicadores);
        setCarregando(false);
      } catch (err) {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErroCarga(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os dados do relatório.'
        );
        setCarregando(false);
      }
    }

    void carregarRelatorio();
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [chuva, mareAlta, equipes, previsaoRealMm, reloadTick]);

  const mapaPontos = useMemo(() => {
    const mapa = new Map<number, PontoAvaliado>();
    for (const p of pontos) {
      mapa.set(p.id, p);
    }
    return mapa;
  }, [pontos]);

  const listaDescobertos = useMemo(() => {
    if (!resultadoRota) return [];
    return resultadoRota.descobertos
      .map((id) => mapaPontos.get(id))
      .filter((p): p is PontoAvaliado => Boolean(p))
      .sort((a, b) => b.avaliacao.nota - a.avaliacao.nota || a.id - b.id);
  }, [resultadoRota, mapaPontos]);

  const ganhoMaisUmaEquipe = useMemo(() => {
    if (!resultadoRota?.curva?.length) return null;
    const atual = resultadoRota.curva.find((c) => c.equipes === equipes);
    const proxima = resultadoRota.curva.find((c) => c.equipes === equipes + 1);
    if (!atual || !proxima) return null;
    return {
      equipesProxima: proxima.equipes,
      ganho: Math.max(0, proxima.cobertos - atual.cobertos),
      restantes: proxima.descobertos,
    };
  }, [resultadoRota, equipes]);

  function handleImprimir() {
    setDataHoraEmissao(formatarDataHoraAgora(new Date()));
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  return (
    <div className={styles.page}>
      {/* BARRA DE CONTROLES NA TELA (OCULTA NA IMPRESSÃO) */}
      <div className={`${styles.toolbarWrap} ${styles.noPrint}`}>
        <div className={styles.toolbarInner}>
          <div className={styles.toolbarTop}>
            <div className={styles.toolbarTitle}>
              <div className={styles.logoSmall} aria-hidden="true">
                DP
              </div>
              <div>
                <div style={{ fontWeight: 900, fontSize: '1.05rem' }}>
                  DrenaPrev SSA · Relatório Imprimível
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                  Ajuste o cenário e imprima ou salve em PDF pelo navegador
                </div>
              </div>
            </div>

            <div className={styles.toolbarActions}>
              <Link href="/" className={styles.btnTopNav}>
                ← Mapa do gestor
              </Link>
              <Link href="/campo" className={styles.btnTopNav}>
                Tela de campo
              </Link>
              <button
                type="button"
                className={styles.btnPrint}
                onClick={handleImprimir}
              >
                🖨️ Imprimir / Salvar PDF
              </button>
            </div>
          </div>

          <div className={styles.controlesRow}>
            <div className={styles.controleGrupo}>
              <span className={styles.controleLabel}>Chuva 24h</span>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={chuva}
                onChange={(e) => setChuva(Number(e.target.value))}
                className={styles.rangeInput}
                aria-label="Chuva em milímetros nas próximas 24 horas"
              />
              <span className={styles.chuvaChip}>{chuva} mm</span>
              {[0, 20, 40, 60].map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`${styles.miniBtn} ${
                    chuva === v ? styles.miniBtnAtivo : ''
                  }`}
                  onClick={() => setChuva(v)}
                >
                  {v} mm
                </button>
              ))}
              {previsaoRealMm !== null && (
                <button
                  type="button"
                  className={styles.miniBtn}
                  onClick={() =>
                    setChuva(Math.max(0, Math.min(80, previsaoRealMm)))
                  }
                >
                  Previsão ({previsaoRealMm} mm)
                </button>
              )}
            </div>

            <div className={styles.controleGrupo}>
              <span className={styles.controleLabel}>Equipes</span>
              {[1, 2, 3].map((eq) => (
                <button
                  key={eq}
                  type="button"
                  className={`${styles.miniBtn} ${
                    equipes === eq ? styles.miniBtnAtivo : ''
                  }`}
                  onClick={() => setEquipes(eq)}
                >
                  {eq} {eq === 1 ? 'equipe' : 'equipes'}
                </button>
              ))}

              <label className={styles.mareToggle}>
                <input
                  type="checkbox"
                  checked={mareAlta}
                  onChange={(e) => setMareAlta(e.target.checked)}
                />
                Maré alta
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* FOLHA IMPRIMÍVEL */}
      <main className={styles.sheetOuter}>
        <article className={styles.sheet}>
          {/* CABEÇALHO DRENAPREV SSA */}
          <header className={styles.reportHeader}>
            <div className={styles.headerLeft}>
              <div className={styles.headerKicker}>
                <span>DrenaPrev SSA</span>
                <span className={styles.seloSimulado}>
                  Dados simulados — piloto Calçada
                </span>
              </div>
              <h1 className={styles.reportTitle}>
                Relatório Operacional de Priorização Preventiva
              </h1>
              <p className={styles.reportSubtitle}>
                Bairro da Calçada · Salvador-BA — Ordenação preventiva da rotina
                de limpeza de bocas de lobo antes da chuva
              </p>
            </div>

            <div className={styles.headerMeta}>
              <div className={styles.headerMetaRow}>
                <span className={styles.headerMetaLabel}>Emitido em</span>
                <span className={styles.headerMetaValue}>
                  {dataHoraEmissao || '—'}
                </span>
              </div>
              <div className={styles.headerMetaRow}>
                <span className={styles.headerMetaLabel}>Cenário</span>
                <span className={styles.headerMetaValue}>
                  {chuva} mm/24h · {equipes}{' '}
                  {equipes === 1 ? 'equipe' : 'equipes'}
                </span>
              </div>
              <div className={styles.headerMetaRow}>
                <span className={styles.headerMetaLabel}>Maré</span>
                <span className={styles.headerMetaValue}>
                  {mareAlta ? 'Alta (+5 em área baixa)' : 'Normal'}
                </span>
              </div>
            </div>
          </header>

          {/* RESUMO DO CENÁRIO */}
          <section className={styles.cenarioStrip} aria-label="Parâmetros do cenário">
            <div className={styles.cenarioItem}>
              <span className={styles.cenarioLabel}>Chuva simulada (24h)</span>
              <span className={styles.cenarioValor}>{chuva} mm</span>
            </div>
            <div className={styles.cenarioItem}>
              <span className={styles.cenarioLabel}>Equipes em operação</span>
              <span className={styles.cenarioValor}>
                {equipes} {equipes === 1 ? 'equipe' : 'equipes'}
              </span>
            </div>
            <div className={styles.cenarioItem}>
              <span className={styles.cenarioLabel}>Capacidade do ciclo</span>
              <span className={styles.cenarioValor}>
                {resultadoRota?.capacidade ?? equipes * 12} pontos (12/equipe)
              </span>
            </div>
            <div className={styles.cenarioItem}>
              <span className={styles.cenarioLabel}>Total monitorado</span>
              <span className={styles.cenarioValor}>
                {pontos.length || 40} bocas de lobo
              </span>
            </div>
          </section>

          {erroCarga ? (
            <div
              role="alert"
              style={{
                background: '#fee2e2',
                border: '1.5px solid #ef4444',
                color: '#991b1b',
                borderRadius: 12,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                fontWeight: 700,
              }}
            >
              <span>{erroCarga}</span>
              <button
                type="button"
                className="btn-secundario"
                style={{ width: 'fit-content' }}
                onClick={() => {
                  setErroCarga(null);
                  setCarregando(true);
                  setReloadTick((n) => n + 1);
                }}
              >
                Tentar novamente
              </button>
            </div>
          ) : carregando && !indicadores ? (
            <p style={{ textAlign: 'center', fontWeight: 700, padding: 24 }}>
              Carregando indicadores e rotas...
            </p>
          ) : (
            <>
              {/* INDICADORES DO CENÁRIO (GET /api/indicadores) */}
              {indicadores && (
                <section aria-label="Indicadores do cenário">
                  <h2 className={styles.sectionTitle}>
                    Indicadores de cobertura e operação
                  </h2>

                  <div className={styles.kpiPrincipais}>
                    <div className={`${styles.kpiCard} ${styles.kpiCriticos}`}>
                      <div>
                        <div className={styles.kpiLabel}>Críticos</div>
                        <div className={styles.kpiSub}>
                          Urgência máxima sob {chuva} mm
                        </div>
                      </div>
                      <div className={styles.kpiNumero}>
                        {indicadores.criticos}
                      </div>
                    </div>

                    <div className={`${styles.kpiCard} ${styles.kpiCobertos}`}>
                      <div>
                        <div className={styles.kpiLabel}>Cobertos</div>
                        <div className={styles.kpiSub}>
                          Críticos incluídos na rota
                        </div>
                      </div>
                      <div className={styles.kpiNumero}>
                        {indicadores.cobertos}
                      </div>
                    </div>

                    <div
                      className={`${styles.kpiCard} ${
                        indicadores.descobertos > 0
                          ? styles.kpiDescobertos
                          : styles.kpiDescobertosZero
                      }`}
                    >
                      <div>
                        <div className={styles.kpiLabel}>Descobertos</div>
                        <div className={styles.kpiSub}>
                          {indicadores.descobertos > 0
                            ? 'Críticos fora da capacidade'
                            : 'Todos os críticos cobertos'}
                        </div>
                      </div>
                      <div className={styles.kpiNumero}>
                        {indicadores.descobertos}
                      </div>
                    </div>
                  </div>

                  <div className={styles.kpiSecundarios}>
                    <div className={styles.kpiMini}>
                      <span className={styles.kpiMiniLabel}>
                        Limpos no ciclo
                      </span>
                      <span className={styles.kpiMiniValor}>
                        {indicadores.limposNoCiclo}
                      </span>
                    </div>

                    <div className={styles.kpiMini}>
                      <span className={styles.kpiMiniLabel}>
                        Relatos recebidos
                      </span>
                      <span className={styles.kpiMiniValor}>
                        {indicadores.relatosRecebidos}
                      </span>
                    </div>

                    <div className={styles.kpiMini}>
                      <span className={styles.kpiMiniLabel}>
                        Relatos validados
                      </span>
                      <span className={styles.kpiMiniValor}>
                        {indicadores.relatosValidados}
                      </span>
                    </div>

                    <div className={styles.kpiMini}>
                      <span className={styles.kpiMiniLabel}>
                        Fotos rua alagada
                      </span>
                      <span className={styles.kpiMiniValor}>
                        {indicadores.fotosRuaAlagada}
                      </span>
                    </div>

                    <div className={styles.kpiMini}>
                      <span className={styles.kpiMiniLabel}>
                        Previsão chuva
                      </span>
                      <span className={styles.kpiMiniValor}>
                        {indicadores.previsaoMm !== null
                          ? `${indicadores.previsaoMm} mm`
                          : 'N/D'}
                      </span>
                    </div>
                  </div>
                </section>
              )}

              {/* LISTA DESTACADA DOS DESCOBERTOS */}
              <section aria-label="Pontos críticos descobertos">
                <h2 className={styles.sectionTitle}>
                  Pontos críticos descobertos (atenção do gestor)
                </h2>

                {listaDescobertos.length > 0 ? (
                  <div className={styles.descobertosBox}>
                    <div className={styles.descobertosHeader}>
                      <span className={styles.descobertosTitulo}>
                        ⚠ DESCOBERTOS — Fora da rota das {equipes}{' '}
                        {equipes === 1 ? 'equipe' : 'equipes'}
                      </span>
                      <span className={styles.descobertosBadge}>
                        {listaDescobertos.length}{' '}
                        {listaDescobertos.length === 1
                          ? 'ponto descoberto'
                          : 'pontos descobertos'}
                      </span>
                    </div>

                    <div className={styles.descobertosResumo}>
                      Estes pontos atingiram classificação crítica neste cenário
                      de chuva, mas excedem a capacidade atual (
                      {resultadoRota?.capacidade ?? equipes * 12} paradas).
                      {ganhoMaisUmaEquipe && ganhoMaisUmaEquipe.ganho > 0
                        ? ` Reforço de +1 equipe (${ganhoMaisUmaEquipe.equipesProxima} equipes) cobre +${ganhoMaisUmaEquipe.ganho} críticos (restando ${ganhoMaisUmaEquipe.restantes} descobertos).`
                        : ''}
                    </div>

                    <div className={styles.tableWrap}>
                      <table
                        className={`${styles.table} ${styles.tableDescobertos}`}
                      >
                        <thead>
                          <tr>
                            <th>Ponto</th>
                            <th>Endereço</th>
                            <th>Nota</th>
                            <th>Histórico</th>
                            <th>Última limpeza</th>
                            <th>Motivos principais</th>
                            <th className={styles.noPrint}>Campo</th>
                          </tr>
                        </thead>
                        <tbody>
                          {listaDescobertos.map((p) => (
                            <tr key={p.id}>
                              <td>
                                <strong>{p.nome}</strong>
                                <div
                                  style={{
                                    fontSize: '0.74rem',
                                    color: '#64748b',
                                  }}
                                >
                                  ID #{p.id}
                                  {p.pontoBaixo ? ' · Área baixa' : ''}
                                </div>
                              </td>
                              <td>{p.rua}</td>
                              <td>
                                <span
                                  className={`${styles.notaTag} ${styles.notaTagCritico}`}
                                >
                                  {p.avaliacao.nota}
                                </span>
                              </td>
                              <td>{LABEL_HISTORICO[p.historico]}</td>
                              <td className={styles.mono}>
                                {formatarDataCurta(p.ultimaLimpeza)}
                              </td>
                              <td style={{ fontSize: '0.78rem' }}>
                                {p.avaliacao.explicacao.slice(0, 2).join(' · ')}
                              </td>
                              <td className={styles.noPrint}>
                                <Link
                                  href={`/campo/${p.id}`}
                                  className={styles.linkCampo}
                                >
                                  Fechar →
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className={styles.descobertosOk}>
                    ✓ Nenhum ponto crítico descoberto neste cenário (
                    {chuva} mm · {equipes}{' '}
                    {equipes === 1 ? 'equipe' : 'equipes'}). Toda a demanda
                    crítica está atendida nas rotas abaixo.
                  </div>
                )}
              </section>

              {/* COMPARATIVO +1 EQUIPE */}
              {resultadoRota && resultadoRota.curva.length > 0 && (
                <section aria-label="Simulação de reforço de equipes">
                  <h2 className={styles.sectionTitle}>
                    Impacto de reforço (+1 equipe)
                  </h2>
                  <div className={styles.curvaGrid}>
                    {resultadoRota.curva.map((c) => (
                      <div
                        key={c.equipes}
                        className={`${styles.curvaItem} ${
                          c.equipes === equipes ? styles.curvaItemAtual : ''
                        }`}
                      >
                        <div className={styles.curvaTitulo}>
                          {c.equipes}{' '}
                          {c.equipes === 1 ? 'equipe' : 'equipes'}
                          {c.equipes === equipes ? ' (atual)' : ''}
                        </div>
                        <div className={styles.curvaNums}>
                          Cobertos: <strong>{c.cobertos}</strong> · Descobertos:{' '}
                          <strong
                            style={{
                              color: c.descobertos > 0 ? '#b91c1c' : '#15803d',
                            }}
                          >
                            {c.descobertos}
                          </strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* TABELA DA ROTA POR EQUIPE (POST /api/rotas) */}
              <section aria-label="Rota preventiva por equipe">
                <h2 className={styles.sectionTitle}>
                  Rota preventiva por equipe (ordem de visita a partir da base)
                </h2>

                {!resultadoRota || resultadoRota.rotas.length === 0 ? (
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    Nenhum ponto em estado crítico ou de atenção alocado para
                    este cenário.
                  </p>
                ) : (
                  <div className={styles.equipesStack}>
                    {resultadoRota.rotas.map((rotaEquipe) => {
                      const qtdCriticos = rotaEquipe.itens.filter(
                        (item) =>
                          mapaPontos.get(item.pontoId)?.avaliacao.cor ===
                          'critico'
                      ).length;

                      return (
                        <div
                          key={rotaEquipe.equipe}
                          className={styles.equipeCard}
                        >
                          <div
                            className={`${styles.equipeHeader} ${classeCabecalhoEquipe(
                              rotaEquipe.equipe
                            )}`}
                          >
                            <span className={styles.equipeTitulo}>
                              Equipe {rotaEquipe.equipe} — Roteiro de Limpeza
                            </span>
                            <span className={styles.equipeMeta}>
                              {rotaEquipe.itens.length} paradas ({qtdCriticos}{' '}
                              {qtdCriticos === 1 ? 'crítico' : 'críticos'})
                            </span>
                          </div>

                          {rotaEquipe.itens.length === 0 ? (
                            <div
                              style={{
                                padding: 12,
                                fontSize: '0.84rem',
                                color: 'var(--text-muted)',
                              }}
                            >
                              Sem paradas atribuídas a esta equipe neste
                              cenário.
                            </div>
                          ) : (
                            <div className={styles.tableWrap}>
                              <table className={styles.table}>
                                <thead>
                                  <tr>
                                    <th style={{ width: 54 }}>Ordem</th>
                                    <th>Ponto</th>
                                    <th>Endereço</th>
                                    <th>Situação</th>
                                    <th style={{ width: 64 }}>Nota</th>
                                    <th>Última limpeza / Obs.</th>
                                    <th style={{ width: 98 }}>Execução</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {rotaEquipe.itens.map((item) => {
                                    const p = mapaPontos.get(item.pontoId);
                                    const cor: Cor =
                                      p?.avaliacao.cor ?? 'atencao';
                                    return (
                                      <tr key={item.pontoId}>
                                        <td>
                                          <span className={styles.ordemBadge}>
                                            {item.ordem}
                                          </span>
                                        </td>
                                        <td>
                                          <strong>
                                            {p?.nome ?? `Ponto ${item.pontoId}`}
                                          </strong>
                                          <div
                                            style={{
                                              fontSize: '0.73rem',
                                              color: '#64748b',
                                            }}
                                          >
                                            ID #{item.pontoId}
                                          </div>
                                        </td>
                                        <td>{p?.rua ?? 'Calçada'}</td>
                                        <td>
                                          <span
                                            className={`${styles.statusPill} ${classeStatusCor(
                                              cor
                                            )}`}
                                          >
                                            {LABEL_COR[cor]}
                                          </span>
                                        </td>
                                        <td>
                                          <span
                                            className={`${styles.notaTag} ${
                                              cor === 'critico'
                                                ? styles.notaTagCritico
                                                : ''
                                            }`}
                                          >
                                            {item.nota}
                                          </span>
                                        </td>
                                        <td style={{ fontSize: '0.78rem' }}>
                                          {p
                                            ? formatarDataCurta(p.ultimaLimpeza)
                                            : '—'}
                                          {p?.verificar
                                            ? ' · 💧 Verificar alagamento'
                                            : ''}
                                          {p?.pontoBaixo ? ' · Área baixa' : ''}
                                        </td>
                                        <td>
                                          <span
                                            className={styles.checkPrintOnly}
                                          >
                                            ☐ Limpo
                                          </span>
                                          <Link
                                            href={`/campo/${item.pontoId}`}
                                            className={`${styles.linkCampo} ${styles.noPrint}`}
                                          >
                                            Abrir campo
                                          </Link>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {indicadoresEmFallback && (
                <div className={`${styles.avisoFonte} ${styles.noPrint}`}>
                  Pontos e rotas carregados da API real (GET /api/pontos e POST
                  /api/rotas). Contadores complementares de relatos em modo
                  temporário aguardando GET /api/indicadores.
                </div>
              )}
            </>
          )}

          {/* RODAPÉ */}
          <footer className={styles.reportFooter}>
            <span>
              DrenaPrev SSA · Piloto Calçada (dados fictícios simulados) — Apoio
              para ordenar a rotina de limpeza preventiva.
            </span>
            <span>Emitido em {dataHoraEmissao || '—'}</span>
          </footer>
        </article>
      </main>
    </div>
  );
}
