'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Droplets,
  LocateFixed,
  Lock,
  TriangleAlert,
} from 'lucide-react';
import type { Cor, Historico, PontoAvaliado, RespostaPontos } from '@/lib/tipos';
import { distanciaM } from '@/lib/geo';
import { CapturaFoto, type FotoProcessada } from '@/components/CapturaFoto';
import styles from './FechamentoCampo.module.css';

const RAIO_MAXIMO_M = 50;
const JUSTIFICATIVA_MAX = 500;

interface ExecucaoConcluida {
  pontoId: number;
  fechadoEm: string;
  distanciaM: number;
  justificativa?: string;
  fotoPreviewUrl?: string;
}

interface ErroApiExecucao {
  ok?: boolean;
  codigo?: string;
  erro?: string;
  mensagem?: string;
  distanciaM?: number;
  limiteM?: number;
  exigeJustificativa?: boolean;
}

const LABEL_COR: Record<Cor, string> = {
  critico: 'Crítico',
  atencao: 'Atenção',
  controlado: 'Controlado',
  reparo: 'Reparo estrutural',
};

const COR_TEXTO: Record<Cor, string> = {
  critico: 'var(--cor-critico-texto)',
  atencao: 'var(--cor-atencao-texto)',
  controlado: 'var(--cor-controlado-texto)',
  reparo: 'var(--cor-reparo-texto)',
};

const LABEL_HISTORICO: Record<Historico, string> = {
  sem: 'Sem registro',
  eventual: 'Eventual',
  recorrente: 'Recorrente',
  cronico: 'Crônico',
};

function formatarData(iso: string): string {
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

function formatarDataHora(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function classeCardPorCor(cor: Cor): string {
  switch (cor) {
    case 'critico':
      return styles.pontoCardCritico;
    case 'atencao':
      return styles.pontoCardAtencao;
    case 'controlado':
      return styles.pontoCardControlado;
    case 'reparo':
      return styles.pontoCardReparo;
  }
}

function classeBolaPorCor(cor: Cor): string {
  switch (cor) {
    case 'critico':
      return styles.bolaCritico;
    case 'atencao':
      return styles.bolaAtencao;
    case 'controlado':
      return styles.bolaControlado;
    case 'reparo':
      return styles.bolaReparo;
  }
}

function marcarPontoComoFechado(
  ponto: PontoAvaliado,
  fechadoEm: string
): PontoAvaliado {
  return {
    ...ponto,
    ultimaLimpeza: fechadoEm,
    avaliacao: {
      ...ponto.avaliacao,
      cor: 'controlado',
      limpoRecente: true,
      explicacao: [
        'Limpeza concluída em campo neste ciclo (≤7 dias sem relato posterior): controlado',
        ...ponto.avaliacao.explicacao.filter(
          (l) => !l.toLowerCase().includes('limpo')
        ),
      ],
    },
  };
}

export function FechamentoCampo({
  emDialogo = false,
}: {
  emDialogo?: boolean;
}) {
  const params = useParams<{ pontoId: string }>();
  const pontoIdParam = decodeURIComponent(params?.pontoId ?? '');
  const pontoId = Number(pontoIdParam);
  const idValido = Number.isInteger(pontoId) && pontoId > 0;

  const [ponto, setPonto] = useState<PontoAvaliado | null>(null);
  const [carregando, setCarregando] = useState(idValido);
  const [erroCargaPonto, setErroCargaPonto] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [ehGestor, setEhGestor] = useState<boolean>(false);

  const [foto, setFoto] = useState<FotoProcessada | null>(null);
  const [gps, setGps] = useState<{
    lat: number;
    lng: number;
    precisaoM?: number;
  } | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [erroGps, setErroGps] = useState<string | null>(null);

  const [exigeJustificativa, setExigeJustificativa] = useState(false);
  const [mensagemDistancia, setMensagemDistancia] = useState<string | null>(
    null
  );
  const [exigeLoginGestor, setExigeLoginGestor] = useState(false);
  const [mensagemGestor, setMensagemGestor] = useState<string | null>(null);
  const [justificativa, setJustificativa] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [execucaoConcluida, setExecucaoConcluida] =
    useState<ExecucaoConcluida | null>(null);
  const [snackFechado, setSnackFechado] = useState(false);

  useEffect(() => {
    if (!execucaoConcluida) return;
    setSnackFechado(true);
    const id = window.setTimeout(() => setSnackFechado(false), 4000);
    return () => window.clearTimeout(id);
  }, [execucaoConcluida]);

  const justificativaRef = useRef<HTMLTextAreaElement | null>(null);

  const capturarGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErroGps(
        'Este navegador não disponibilizou GPS. Verifique a permissão de localização do aparelho.'
      );
      return;
    }

    setBuscandoGps(true);
    setErroGps(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuscandoGps(false);
        setGps({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          precisaoM: Number.isFinite(pos.coords.accuracy)
            ? Math.round(pos.coords.accuracy)
            : undefined,
        });
      },
      (err) => {
        setBuscandoGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErroGps(
            'Permissão de GPS negada. Libere a localização do navegador e toque em tentar novamente.'
          );
        } else if (err.code === err.TIMEOUT) {
          setErroGps(
            'Tempo esgotado ao buscar o GPS. Tente novamente em área aberta.'
          );
        } else {
          setErroGps(
            'Não foi possível obter a localização GPS agora. Tente novamente.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }, []);

  // Verifica se há sessão de gestor ativa (GET /api/login)
  useEffect(() => {
    let ativo = true;

    async function checarSessao() {
      try {
        const res = await fetch('/api/login', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { gestor?: boolean };
        if (ativo) {
          const logado = Boolean(data.gestor);
          setEhGestor(logado);
          if (logado) {
            setExigeLoginGestor(false);
            setMensagemGestor(null);
          }
        }
      } catch {
        // segue como não autenticado
      }
    }

    void checarSessao();
    const onFocus = () => {
      void checarSessao();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      ativo = false;
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Carrega o ponto real via GET /api/pontos
  useEffect(() => {
    if (!idValido) return;

    const controller = new AbortController();
    let ativo = true;

    async function carregarPonto() {
      try {
        const res = await fetch('/api/pontos?chuva=40&mare=0', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Falha ao consultar ponto (HTTP ${res.status})`);
        }
        const data = (await res.json()) as RespostaPontos;
        const encontrado = data.pontos.find((p) => p.id === pontoId) ?? null;
        if (!ativo) return;
        setErroCargaPonto(null);
        setPonto(encontrado);
      } catch (err) {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErroCargaPonto(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar o ponto.'
        );
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void carregarPonto();
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [idValido, pontoId, reloadTick]);

  // Tenta capturar GPS automaticamente ao abrir no celular
  useEffect(() => {
    if (!idValido) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    let ativo = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!ativo) return;
        setGps({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          precisaoM: Number.isFinite(pos.coords.accuracy)
            ? Math.round(pos.coords.accuracy)
            : undefined,
        });
      },
      () => {
        // Usuário pode acionar o botão manualmente
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );

    return () => {
      ativo = false;
    };
  }, [idValido]);

  const distanciaCalculadaM =
    ponto && gps ? Math.round(distanciaM(gps, ponto)) : null;
  const foraDoRaio =
    distanciaCalculadaM !== null && distanciaCalculadaM > RAIO_MAXIMO_M;

  const pontoFechado = Boolean(execucaoConcluida);
  const corExibida: Cor = pontoFechado
    ? 'controlado'
    : (ponto?.avaliacao.cor ?? 'atencao');

  const loginUrl = idValido
    ? `/login?next=${encodeURIComponent(`/campo/${pontoId}`)}`
    : '/login';

  function abrirCampoJustificativa(mensagem: string) {
    setExigeJustificativa(true);
    setMensagemDistancia(mensagem);
    setErroEnvio(null);
    setTimeout(() => {
      justificativaRef.current?.focus();
      justificativaRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
  }

  async function handleEnviarFechamento(e: React.FormEvent) {
    e.preventDefault();
    if (!ponto || !foto || !gps || enviando) return;

    if (exigeJustificativa && !justificativa.trim()) {
      setErroEnvio(
        'Preencha a justificativa da distância antes de enviar o fechamento.'
      );
      justificativaRef.current?.focus();
      return;
    }

    setEnviando(true);
    setErroEnvio(null);
    setExigeLoginGestor(false);
    setMensagemGestor(null);

    const formData = new FormData();
    formData.append('ponto_id', String(ponto.id));
    formData.append('lat', String(gps.lat));
    formData.append('lng', String(gps.lng));
    formData.append('foto', foto.file);
    if (justificativa.trim()) {
      formData.append('justificativa', justificativa.trim());
    }

    try {
      const res = await fetch('/api/execucoes', {
        method: 'POST',
        body: formData,
      });

      const body = (await res.json().catch(() => ({}))) as ErroApiExecucao & {
        pontoId?: number;
        ultimaLimpeza?: string;
        fechadoEm?: string;
      };

      if (res.ok) {
        const fechadoEm =
          body.fechadoEm || body.ultimaLimpeza || new Date().toISOString();
        const distFinal =
          typeof body.distanciaM === 'number'
            ? Math.round(body.distanciaM)
            : (distanciaCalculadaM ?? 0);

        setExecucaoConcluida({
          pontoId: ponto.id,
          fechadoEm,
          distanciaM: distFinal,
          justificativa: justificativa.trim() || undefined,
          fotoPreviewUrl: foto.previewUrl,
        });
        setPonto((atual) =>
          atual ? marcarPontoComoFechado(atual, fechadoEm) : atual
        );
        setExigeJustificativa(false);
        setMensagemDistancia(null);
        setExigeLoginGestor(false);
        setMensagemGestor(null);
        return;
      }

      const msg =
        body.mensagem ||
        body.erro ||
        `Erro ao registrar fechamento (HTTP ${res.status}).`;

      // 422 com erro de distância -> exige justificativa (+ gestor logado)
      if (
        body.codigo === 'DISTANCIA' ||
        body.exigeJustificativa === true ||
        /dist[aâ]nc|limite de \d+\s*m|justificativ/i.test(msg)
      ) {
        abrirCampoJustificativa(msg);
        return;
      }

      // 403 -> fora de 50 m sem gestor autenticado
      if (res.status === 403 || body.codigo === 'GESTOR') {
        setExigeJustificativa(true);
        setExigeLoginGestor(true);
        setMensagemGestor(msg);
        return;
      }

      setErroEnvio(msg);
    } catch {
      setErroEnvio(
        'Não foi possível conectar ao servidor para registrar o fechamento. Verifique sua conexão e tente novamente.'
      );
    } finally {
      setEnviando(false);
    }
  }

  function simularGpsNoPonto() {
    if (!ponto) return;
    setErroGps(null);
    setExigeLoginGestor(false);
    setMensagemGestor(null);
    setGps({ lat: ponto.lat, lng: ponto.lng, precisaoM: 6 });
  }

  function simularGpsDistante() {
    if (!ponto) return;
    setErroGps(null);
    // ~120 m ao norte do ponto (0,0011° de latitude ≈ 122 m)
    setGps({
      lat: Number((ponto.lat + 0.0011).toFixed(6)),
      lng: ponto.lng,
      precisaoM: 12,
    });
  }

  const podeEnviar = Boolean(
    ponto &&
      foto &&
      gps &&
      !enviando &&
      (!exigeJustificativa || justificativa.trim().length > 0)
  );

  return (
    <div className={emDialogo ? styles.paginaDialogo : styles.page}>
      {!emDialogo && (
        <div className="faixa-simulado">
          <span className="faixa-simulado-tag">
            <span className="faixa-simulado-dot" />
            Dados simulados — piloto Calçada
          </span>
          <span className="faixa-simulado-sub">
            Apoio à equipe de campo · ordenação da rotina
          </span>
        </div>
      )}

      {!emDialogo && (
      <header className={styles.topbar}>
        <Link href="/campo" className={styles.voltar} aria-label="Voltar aos pontos">
          <ArrowLeft size={22} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <div className={styles.brandWrap}>
          <div className={styles.brandTitle}>DrenaPrev SSA · Campo</div>
          <div className={styles.brandSub}>Fechamento com foto do depois</div>
        </div>
        <nav className={styles.navLinks} aria-label="Navegação rápida">
          {ehGestor ? (
            <span className={styles.seloGestorNav}>Gestor</span>
          ) : (
            <Link href={loginUrl} className={styles.navBtn}>
              Login gestor
            </Link>
          )}
          <Link href="/campo" className={styles.navBtn}>
            Pontos
          </Link>
          <Link href="/" className={styles.navBtn}>
            Mapa
          </Link>
        </nav>
      </header>
      )}

      <main className={styles.container}>
        {carregando ? (
          <section
            className={styles.card}
            aria-busy="true"
            aria-label="Carregando informações do ponto"
          >
            <div className={styles.esqueletoTitulo} />
            <div className={styles.esqueletoLinha} />
            <div className={styles.esqueletoBloco} />
          </section>
        ) : erroCargaPonto ? (
          <section className={styles.card}>
            <div className={styles.alertaErro} role="alert">
              {erroCargaPonto}
            </div>
            <button
              type="button"
              className={styles.btnPrimario}
              onClick={() => {
                setErroCargaPonto(null);
                setCarregando(true);
                setReloadTick((n) => n + 1);
              }}
            >
              Tentar novamente
            </button>
          </section>
        ) : !idValido || !ponto ? (
          <section className={styles.card}>
            <h1 style={{ fontSize: '1.125rem', fontWeight: 500 }}>
              Ponto não encontrado
            </h1>
            <p className={styles.stepDesc}>
              Não localizamos o ponto &ldquo;{pontoIdParam}&rdquo; no piloto da
              Calçada. Escolha um ponto válido da lista de campo ou volte ao
              mapa.
            </p>
            <Link href="/campo" className={styles.btnPrimario}>
              Ver pontos de campo
            </Link>
            <Link href="/" className={styles.btnSecundario}>
              Voltar ao mapa
            </Link>
          </section>
        ) : (
          <>
            {/* CARTÃO DO PONTO (FICA VERDE AO FECHAR) */}
            <section
              className={`${styles.pontoCard} ${classeCardPorCor(corExibida)}`}
              aria-live="polite"
            >
              <div className={styles.pontoHeader}>
                <div className={styles.pontoIdent}>
                  <div
                    className={`${styles.pontoBola} ${classeBolaPorCor(corExibida)}`}
                    aria-label={`Situação ${LABEL_COR[corExibida]}`}
                  >
                    {pontoFechado ? (
                      <Check size={18} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      `#${ponto.id}`
                    )}
                  </div>
                  <div>
                    <h1 className={styles.pontoTitulo}>{ponto.nome}</h1>
                    <p className={styles.pontoRua}>{ponto.rua}</p>
                  </div>
                </div>

                <div className={styles.notaPill}>
                  <span className={styles.notaLabel}>Urgência</span>
                  <span
                    className={styles.notaValor}
                    style={{ color: COR_TEXTO[corExibida] }}
                  >
                    {ponto.avaliacao.nota}
                  </span>
                </div>
              </div>

              <div className={styles.badgesRow}>
                <span className={`badge-cor ${corExibida}`}>
                  {LABEL_COR[corExibida]}
                </span>
                {pontoFechado && (
                  <span className={styles.badgeFechado}>
                    <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                    Ponto fechado
                  </span>
                )}
                {ponto.verificar && !pontoFechado && (
                  <span className={styles.badgeVerificar}>
                    <Droplets size={16} strokeWidth={1.75} aria-hidden="true" />
                    Verificar alagamento
                  </span>
                )}
              </div>

              <div className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <div className={styles.metaLabel}>Histórico</div>
                  <div className={styles.metaValor}>
                    {LABEL_HISTORICO[ponto.historico]}
                  </div>
                </div>
                <div className={styles.metaItem}>
                  <div className={styles.metaLabel}>Última limpeza</div>
                  <div className={styles.metaValor}>
                    {pontoFechado
                      ? 'Agora (neste ciclo)'
                      : formatarData(ponto.ultimaLimpeza)}
                  </div>
                </div>
                <div className={styles.metaItem}>
                  <div className={styles.metaLabel}>Área baixa</div>
                  <div className={styles.metaValor}>
                    {ponto.pontoBaixo ? 'Sim (sensível à maré)' : 'Não'}
                  </div>
                </div>
                <div className={styles.metaItem}>
                  <div className={styles.metaLabel}>Coordenadas</div>
                  <div
                    className={styles.metaValor}
                    style={{
                      fontFamily: 'var(--font-geist-mono), monospace',
                      fontSize: '0.78rem',
                    }}
                  >
                    {ponto.lat.toFixed(5)}, {ponto.lng.toFixed(5)}
                  </div>
                </div>
              </div>

              {ponto.avaliacao.explicacao.length > 0 && (
                <ul className={styles.explicacaoLista}>
                  {ponto.avaliacao.explicacao.slice(0, 3).map((linha, idx) => (
                    <li key={idx}>{linha}</li>
                  ))}
                </ul>
              )}
            </section>

            {/* ESTADO FINAL: PONTO FECHADO */}
            {execucaoConcluida ? (
              <section className={styles.sucessoCard} aria-live="polite">
                <div className={styles.sucessoTopo}>
                  <div className={styles.sucessoCheck} aria-hidden="true">
                    <Check size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className={styles.sucessoTitulo}>Ponto fechado</h2>
                    <p className={styles.sucessoSub}>
                      Limpeza registrada! {ponto.nome} ficou verde (controlado)
                      para este ciclo.
                    </p>
                  </div>
                </div>

                {execucaoConcluida.fotoPreviewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={execucaoConcluida.fotoPreviewUrl}
                    alt={`Foto do depois do ${ponto.nome}`}
                    className={styles.sucessoFoto}
                  />
                )}

                <div className={styles.sucessoDetalhes}>
                  <div className={styles.sucessoLinha}>
                    <span>Ponto</span>
                    <strong>
                      {ponto.nome} (#{execucaoConcluida.pontoId})
                    </strong>
                  </div>
                  <div className={styles.sucessoLinha}>
                    <span>Concluído em</span>
                    <strong>
                      {formatarDataHora(execucaoConcluida.fechadoEm)}
                    </strong>
                  </div>
                  <div className={styles.sucessoLinha}>
                    <span>Distância do ponto</span>
                    <strong>{execucaoConcluida.distanciaM} m</strong>
                  </div>
                  {execucaoConcluida.justificativa && (
                    <div>
                      <div style={{ fontWeight: 600, marginTop: 4 }}>
                        Justificativa informada:
                      </div>
                      <div>{execucaoConcluida.justificativa}</div>
                    </div>
                  )}
                </div>

                <div className={styles.sucessoAcoes}>
                  <Link href="/campo" className={styles.btnPrimario}>
                    Ir para próximo ponto da equipe
                  </Link>
                  <Link href="/relatorio" className={styles.btnSecundario}>
                    Ver relatório imprimível
                  </Link>
                  <Link href="/" className={styles.btnSecundario}>
                    Voltar ao mapa da Calçada
                  </Link>
                </div>
              </section>
            ) : (
              /* FORMULÁRIO DE FECHAMENTO EM CAMPO */
              <form
                onSubmit={handleEnviarFechamento}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                {/* PASSO 1: FOTO DO DEPOIS */}
                <section className={styles.card}>
                  <div className={styles.stepHeader}>
                    <h2 className={styles.stepTitle}>
                      <span
                        className={`${styles.stepNum} ${
                          foto ? styles.stepNumDone : ''
                        }`}
                      >
                        {foto ? (
                          <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          '1'
                        )}
                      </span>
                      Foto do depois
                    </h2>
                  </div>
                  <p className={styles.stepDesc}>
                    Tire uma foto clara da boca de lobo após a limpeza para
                    comprovar o fechamento do ponto.
                  </p>

                  <CapturaFoto foto={foto} onChange={setFoto} />
                </section>

                {/* PASSO 2: GPS */}
                <section className={styles.card}>
                  <div className={styles.stepHeader}>
                    <h2 className={styles.stepTitle}>
                      <span
                        className={`${styles.stepNum} ${
                          gps ? styles.stepNumDone : ''
                        }`}
                      >
                        {gps ? (
                          <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          '2'
                        )}
                      </span>
                      Localização GPS da equipe
                    </h2>
                  </div>

                  <p className={styles.stepDesc}>
                    Até {RAIO_MAXIMO_M} m do ponto, a equipe fecha direto. Acima
                    de {RAIO_MAXIMO_M} m, é obrigatório estar{' '}
                    <strong>logado como gestor</strong> e informar uma{' '}
                    <strong>justificativa</strong>.
                  </p>

                  {gps ? (
                    <div
                      className={`${styles.gpsBox} ${
                        foraDoRaio ? styles.gpsBoxLonge : styles.gpsBoxOk
                      }`}
                    >
                      <div className={styles.gpsDist}>
                        {!foraDoRaio
                          ? `GPS capturado · a ${distanciaCalculadaM} m do ponto (dentro de ${RAIO_MAXIMO_M} m)`
                          : `GPS capturado · a ${distanciaCalculadaM} m do ponto (acima de ${RAIO_MAXIMO_M} m)`}
                      </div>
                      <div className={styles.gpsCoords}>
                        Lat {gps.lat.toFixed(6)} · Lng {gps.lng.toFixed(6)}
                        {gps.precisaoM ? ` (±${gps.precisaoM} m)` : ''}
                      </div>
                    </div>
                  ) : (
                    <div className={styles.gpsBox}>
                      <div className={styles.gpsDist}>
                        {buscandoGps
                          ? 'Obtendo sinal de GPS...'
                          : 'GPS ainda não capturado'}
                      </div>
                    </div>
                  )}

                  {foraDoRaio && !ehGestor && (
                    <div className={styles.gestorAvisoBox} role="note">
                      <div className={`${styles.gestorAvisoTitulo} ${styles.tituloAviso}`}>
                        <Lock size={18} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          Fechamento a mais de {RAIO_MAXIMO_M} m exige gestor
                          logado + justificativa
                        </span>
                      </div>
                      <p className={styles.gestorAvisoTexto}>
                        Você está a {distanciaCalculadaM} m deste ponto e não
                        está autenticado como gestor. Entre como gestor ou
                        aproxime-se a até {RAIO_MAXIMO_M} m do local.
                      </p>
                      <Link href={loginUrl} className={styles.btnLoginGestor}>
                        Entrar como gestor (/login) →
                      </Link>
                    </div>
                  )}

                  {foraDoRaio && ehGestor && (
                    <div className={styles.gestorOkTag}>
                      <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                      Gestor autenticado — acima de {RAIO_MAXIMO_M} m, envie
                      com justificativa.
                    </div>
                  )}

                  {erroGps && (
                    <div className={styles.alertaErro} role="alert">
                      {erroGps}
                    </div>
                  )}

                  <div className={styles.gpsAcoes}>
                    <button
                      type="button"
                      className={styles.btnSecundario}
                      onClick={capturarGps}
                      disabled={buscandoGps}
                    >
                      <LocateFixed size={18} strokeWidth={1.75} aria-hidden="true" />
                      {buscandoGps
                        ? 'Buscando localização...'
                        : gps
                          ? 'Atualizar localização GPS'
                          : 'Capturar localização GPS'}
                    </button>

                    <details className={styles.testeDetails}>
                      <summary className={styles.testeSummary}>
                        Simulação rápida de GPS (para demonstração do piloto)
                      </summary>
                      <div className={styles.testeBtns}>
                        <button
                          type="button"
                          className={styles.btnTeste}
                          onClick={simularGpsNoPonto}
                        >
                          Usar GPS no ponto (0 m)
                        </button>
                        <button
                          type="button"
                          className={styles.btnTeste}
                          onClick={simularGpsDistante}
                        >
                          Simular GPS distante (~120 m)
                        </button>
                      </div>
                    </details>
                  </div>
                </section>

                {/* JUSTIFICATIVA (EXIBIDA QUANDO A API RESPONDE ERRO DE DISTÂNCIA) */}
                {exigeJustificativa && (
                  <section
                    className={styles.justificativaCard}
                    role="alert"
                    aria-live="assertive"
                  >
                    <div className={`${styles.justificativaAlerta} ${styles.tituloAviso}`}>
                      <TriangleAlert size={18} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {mensagemDistancia ||
                          `Localização acima de ${RAIO_MAXIMO_M} m do ponto.`}
                      </span>
                    </div>

                    <label
                      htmlFor="justificativa-distancia"
                      className={styles.justificativaLabel}
                    >
                      Justificativa pela distância (obrigatória)
                    </label>
                    <textarea
                      ref={justificativaRef}
                      id="justificativa-distancia"
                      className={styles.justificativaInput}
                      value={justificativa}
                      onChange={(e) => setJustificativa(e.target.value)}
                      maxLength={JUSTIFICATIVA_MAX}
                      placeholder="Ex.: Sinal de GPS desviou perto dos prédios; equipe concluiu a limpeza no ponto informado."
                      required
                    />
                    <div className={styles.justificativaFooter}>
                      <span>
                        Acima de {RAIO_MAXIMO_M} m exige gestor logado e
                        justificativa.
                      </span>
                      <span>
                        {justificativa.length}/{JUSTIFICATIVA_MAX}
                      </span>
                    </div>

                    {!ehGestor && (
                      <Link href={loginUrl} className={styles.btnLoginGestor}>
                        Fazer login como gestor (/login) →
                      </Link>
                    )}
                  </section>
                )}

                {/* BLOQUEIO 403 QUANDO TENTA FECHAR A >50m SEM GESTOR LOGADO */}
                {exigeLoginGestor && (
                  <section
                    className={styles.gestorAvisoBox}
                    role="alert"
                    aria-live="assertive"
                  >
                    <div className={`${styles.gestorAvisoTitulo} ${styles.tituloAviso}`}>
                      <Lock size={18} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        Login de gestor obrigatório para fechar longe do ponto
                      </span>
                    </div>
                    <p className={styles.gestorAvisoTexto}>
                      {mensagemGestor ||
                        `Apenas um gestor autenticado pode concluir o fechamento a mais de ${RAIO_MAXIMO_M} m do ponto, com justificativa.`}
                    </p>
                    <Link href={loginUrl} className={styles.btnLoginGestor}>
                      Ir para login do gestor (/login) →
                    </Link>
                  </section>
                )}

                {erroEnvio && (
                  <div className={styles.alertaErro} role="alert">
                    {erroEnvio}
                  </div>
                )}

                <button
                  type="submit"
                  className={styles.btnFecharPonto}
                  disabled={!podeEnviar}
                >
                  {enviando
                    ? 'Enviando fechamento...'
                    : exigeJustificativa
                      ? 'Enviar fechamento com justificativa'
                      : 'Concluir limpeza e fechar ponto'}
                </button>

                {(!foto || !gps) && (
                  <p
                    style={{
                      textAlign: 'center',
                      fontSize: '0.82rem',
                      color: 'var(--text-muted)',
                      fontWeight: 600,
                    }}
                  >
                    {!foto && !gps
                      ? 'Tire a foto do depois e capture o GPS para liberar o fechamento.'
                      : !foto
                        ? 'Falta tirar a foto do depois.'
                        : 'Falta capturar a localização GPS.'}
                  </p>
                )}
              </form>
            )}
          </>
        )}
      </main>
      {snackFechado && (
        <div className={styles.snackbar} role="status">
          Ponto fechado
        </div>
      )}
    </div>
  );
}
