'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CENTRO_MAPA } from '@/lib/demo';
import { distanciaM } from '@/lib/geo';
import type { Condicao, NivelAgua, RespostaPontos } from '@/lib/tipos';
import { CapturaFoto, type FotoProcessada } from '@/components/CapturaFoto';
import {
  MapaSeletorLocal,
  type PontoMapaSeletor,
} from '@/components/MapaSeletorLocal';
import { AvisoSeguranca } from '@/components/marca/Marca';
import { ArrowLeft, Check } from 'lucide-react';
import {
  IconeBoca,
  IconeGps,
  IconeRua,
  IconeSeta,
} from '@/app/relatar/icones';
import styles from '@/app/relatar/superficie.module.css';

const ROTULOS_PASSO = ['Tipo', 'Foto', 'Local', 'Estado'] as const;

type TipoRelato = 'boca' | 'rua';

const RAIO_PILOTO_M = 500;
const AVISO_FORA_AREA =
  'Você está fora da área do piloto; toque no mapa da Calçada para marcar o local';

interface PontoSugerido {
  id: number;
  nome: string;
  rua: string;
  distanciaM?: number;
}

const OPCOES_CONDICAO: { valor: Condicao; titulo: string; desc: string }[] = [
  {
    valor: 'areia_entulho',
    titulo: 'Areia ou entulho',
    desc: 'Acúmulo parcial de areia, terra ou resto de obra',
  },
  {
    valor: 'lixo',
    titulo: 'Lixo ou folhas',
    desc: 'Resíduos sólidos, sacolas ou galhos bloqueando a grade',
  },
  {
    valor: 'obstrucao_total',
    titulo: 'Obstrução total',
    desc: 'Boca de lobo completamente entupida — água não passa',
  },
  {
    valor: 'grade_quebrada',
    titulo: 'Grade quebrada ou ausente',
    desc: 'Dano estrutural na tampa ou grelha (requer reparo)',
  },
];

const OPCOES_NIVEL: { valor: NivelAgua; titulo: string; desc: string }[] = [
  {
    valor: 'baixo',
    titulo: 'Baixo',
    desc: 'Lâmina d’água até a altura do tornozelo / meio-fio',
  },
  {
    valor: 'medio',
    titulo: 'Médio',
    desc: 'Água cobrindo metade da roda dos veículos',
  },
  {
    valor: 'alto',
    titulo: 'Alto',
    desc: 'Água cobrindo passeio ou impedindo passagem',
  },
];

function extrairPontoSugerido(
  raw: unknown,
  origem: { lat: number; lng: number }
): PontoSugerido | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const candidato =
    obj.ponto && typeof obj.ponto === 'object'
      ? (obj.ponto as Record<string, unknown>)
      : obj;
  if (
    typeof candidato.id === 'number' &&
    typeof candidato.nome === 'string' &&
    typeof candidato.rua === 'string'
  ) {
    let dist: number | undefined;
    if (typeof candidato.distanciaM === 'number') {
      dist = Math.round(candidato.distanciaM);
    } else if (
      typeof candidato.lat === 'number' &&
      typeof candidato.lng === 'number'
    ) {
      dist = Math.round(
        distanciaM(origem, { lat: candidato.lat, lng: candidato.lng })
      );
    }
    return {
      id: candidato.id,
      nome: candidato.nome,
      rua: candidato.rua,
      distanciaM: dist,
    };
  }
  return null;
}

export function Relatar({ emDialogo = false }: { emDialogo?: boolean }) {
  const [passo, setPasso] = useState<1 | 2 | 3 | 4>(1);
  const [tipo, setTipo] = useState<TipoRelato | null>(null);
  const [foto, setFoto] = useState<FotoProcessada | null>(null);
  const [local, setLocal] = useState<{ lat: number; lng: number } | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [avisoGps, setAvisoGps] = useState<string | null>(null);
  const [mostrarMapa, setMostrarMapa] = useState(true);

  const [pontosCalcada, setPontosCalcada] = useState<PontoMapaSeletor[]>([]);
  const [pontoSugerido, setPontoSugerido] = useState<PontoSugerido | null>(
    null
  );
  const [pontoConfirmado, setPontoConfirmado] = useState<boolean>(false);
  const [buscandoPerto, setBuscandoPerto] = useState(false);

  const [condicao, setCondicao] = useState<Condicao | null>(null);
  const [nivelAgua, setNivelAgua] = useState<NivelAgua | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [protocoloGerado, setProtocoloGerado] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [mostrarEnvio, setMostrarEnvio] = useState(false);

  const gpsTentadoRef = useRef(false);

  // Carrega os pontos reais da Calçada para torná-los visíveis e tocáveis no mapa
  useEffect(() => {
    let ativo = true;
    async function carregarPontos() {
      try {
        const res = await fetch('/api/pontos?chuva=40&mare=0', {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = (await res.json()) as RespostaPontos;
        if (!ativo) return;
        setPontosCalcada(
          data.pontos.map((p) => ({
            id: p.id,
            nome: p.nome,
            rua: p.rua,
            lat: p.lat,
            lng: p.lng,
            cor: p.avaliacao.cor,
          }))
        );
      } catch {
        // mapa continua funcionando com clique livre
      }
    }
    carregarPontos();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!protocoloGerado) return;
    setMostrarEnvio(true);
    const id = window.setTimeout(() => setMostrarEnvio(false), 4000);
    return () => window.clearTimeout(id);
  }, [protocoloGerado]);

  const verificarPontoProximo = useCallback(
    async (lat: number, lng: number) => {
      if (tipo !== 'boca') {
        setPontoSugerido(null);
        setPontoConfirmado(false);
        return;
      }
      setBuscandoPerto(true);
      setPontoConfirmado(false);
      try {
        const res = await fetch(`/api/relatos?perto=${lat},${lng}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          setPontoSugerido(null);
          return;
        }
        const data = (await res.json()) as unknown;
        setPontoSugerido(extrairPontoSugerido(data, { lat, lng }));
      } catch {
        setPontoSugerido(null);
      } finally {
        setBuscandoPerto(false);
      }
    },
    [tipo]
  );

  // Clique livre no mapa
  const selecionarLocalMapa = useCallback(
    (coords: { lat: number; lng: number }) => {
      setLocal(coords);
      setAvisoGps(null);
      setPontoSugerido(null);
      setPontoConfirmado(false);
      if (tipo === 'rua') {
        // Rua alagada: toque no mapa já avança (mantém <= 4 toques além da foto)
        setPasso(4);
      } else {
        void verificarPontoProximo(coords.lat, coords.lng);
      }
    },
    [tipo, verificarPontoProximo]
  );

  // Toque direto num ponto (boca de lobo) no mapa da Calçada
  const selecionarPontoDireto = useCallback((ponto: PontoMapaSeletor) => {
    setLocal({ lat: ponto.lat, lng: ponto.lng });
    setAvisoGps(null);
    setPontoSugerido({
      id: ponto.id,
      nome: ponto.nome,
      rua: ponto.rua,
      distanciaM: 0,
    });
    setPontoConfirmado(true);
    // Avança direto para o passo 4 (condição) mantendo no máximo 4 toques além da foto
    setPasso(4);
  }, []);

  const pedirGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setAvisoGps(
        'Seu aparelho não disponibilizou o GPS. Toque no mapa da Calçada para marcar o local.'
      );
      setMostrarMapa(true);
      return;
    }
    setBuscandoGps(true);
    setAvisoGps(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuscandoGps(false);
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        const distCentro = distanciaM(coords, CENTRO_MAPA);
        if (distCentro > RAIO_PILOTO_M) {
          // Fora da área do piloto: NÃO usar GPS e abrir o mapa centrado na Calçada
          setLocal(null);
          setPontoSugerido(null);
          setPontoConfirmado(false);
          setAvisoGps(AVISO_FORA_AREA);
          setMostrarMapa(true);
          return;
        }
        setLocal(coords);
        setAvisoGps(null);
        void verificarPontoProximo(coords.lat, coords.lng);
      },
      () => {
        setBuscandoGps(false);
        setAvisoGps(
          'Não foi possível obter o GPS. Toque no mapa da Calçada para marcar o local.'
        );
        setMostrarMapa(true);
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
    );
  }, [verificarPontoProximo]);

  // Tenta GPS automaticamente ao chegar no passo 3 (evita toque extra do usuário)
  useEffect(() => {
    if (passo !== 3 || gpsTentadoRef.current || local) return;
    gpsTentadoRef.current = true;
    const id = window.setTimeout(() => {
      pedirGps();
    }, 0);
    return () => window.clearTimeout(id);
  }, [passo, local, pedirGps]);

  const podeEnviar = Boolean(
    tipo &&
      foto &&
      local &&
      ((tipo === 'boca' && condicao) || (tipo === 'rua' && nivelAgua)) &&
      !enviando
  );

  async function handleEnviar() {
    if (!podeEnviar || !tipo || !foto || !local) return;
    setEnviando(true);
    setErroEnvio(null);

    const formData = new FormData();
    formData.append('tipo', tipo);
    formData.append('lat', String(local.lat));
    formData.append('lng', String(local.lng));
    if (tipo === 'boca' && pontoSugerido && pontoConfirmado) {
      formData.append('ponto_id', String(pontoSugerido.id));
    }
    if (tipo === 'boca' && condicao) {
      formData.append('condicao', condicao);
    }
    if (tipo === 'rua' && nivelAgua) {
      formData.append('nivel_agua', nivelAgua);
    }
    formData.append('foto', foto.file);

    try {
      const res = await fetch('/api/relatos', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          erro?: string;
          error?: string;
          mensagem?: string;
        };
        setErroEnvio(
          body.erro ||
            body.mensagem ||
            body.error ||
            (res.status === 409
              ? 'Este aparelho já confirmou este ponto hoje.'
              : 'Não foi possível enviar o relato. Tente novamente.')
        );
        return;
      }

      const data = (await res.json()) as { protocolo: string };
      setProtocoloGerado(data.protocolo);
    } catch {
      setErroEnvio(
        'Falha de conexão ao enviar o relato. Verifique sua internet e tente novamente.'
      );
    } finally {
      setEnviando(false);
    }
  }

  function reiniciar() {
    setPasso(1);
    setTipo(null);
    setFoto(null);
    setLocal(null);
    setPontoSugerido(null);
    setPontoConfirmado(false);
    setCondicao(null);
    setNivelAgua(null);
    setErroEnvio(null);
    setAvisoGps(null);
    setMostrarMapa(true);
    setProtocoloGerado(null);
    setCopiado(false);
    gpsTentadoRef.current = false;
  }

  async function copiarProtocolo() {
    if (!protocoloGerado || typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(protocoloGerado);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  const nomeLocal = local
    ? pontoSugerido && pontoConfirmado
      ? `${pontoSugerido.nome} — ${pontoSugerido.rua}`
      : `Local marcado no mapa (${local.lat.toFixed(4)}, ${local.lng.toFixed(4)})`
    : null;

  return (
    <div className={emDialogo ? styles.paginaDialogo : styles.page}>
      {!emDialogo && (
      <header className={styles.topbar}>
        {protocoloGerado || passo === 1 ? (
          <Link
            href="/"
            className={styles.voltar}
            aria-label="Voltar ao mapa da Calçada"
          >
            <ArrowLeft size={22} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            className={styles.voltar}
            aria-label="Voltar"
            onClick={() =>
              setPasso((atual) =>
                atual > 1 ? ((atual - 1) as 1 | 2 | 3 | 4) : atual
              )
            }
          >
            <ArrowLeft size={22} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        <h1 className={styles.tituloBarra}>
          {protocoloGerado ? 'Relato enviado' : 'Enviar relato'}
        </h1>
        <span className={styles.simulado}>Dados simulados</span>
      </header>
      )}
      <AvisoSeguranca />

      <main className={styles.conteudo}>
        {!protocoloGerado && passo === 1 && (
          <p className={styles.intro}>
            Sem cadastro. Sua foto ajuda a ordenar a limpeza das bocas de
            lobo antes da chuva na Calçada.
          </p>
        )}

        {protocoloGerado ? (
          <>
            <section className={styles.card} aria-live="polite">
              <span className={`${styles.status} ${styles.statusOk}`}>
                <Check size={18} strokeWidth={1.75} aria-hidden="true" />
                Recebemos sua foto
              </span>

              <div>
                <div className={styles.intro}>Seu número de protocolo</div>
                <div className={styles.protocolo}>{protocoloGerado}</div>
              </div>

              <p className={styles.texto}>
                Guarde este código para acompanhar a situação do relato. A foto
                só fica visível ao público depois de aprovada pela equipe.
              </p>

              <button
                type="button"
                className={styles.btnSecundario}
                onClick={copiarProtocolo}
              >
                {copiado ? 'Protocolo copiado' : 'Copiar protocolo'}
              </button>
              <button
                type="button"
                className={styles.btnSecundario}
                onClick={reiniciar}
              >
                Enviar outro relato
              </button>
            </section>

            {(mostrarEnvio || copiado) && (
              <div className={styles.snackbar} role="status">
                {copiado ? 'Protocolo copiado' : 'Relato enviado'}
              </div>
            )}

            <div className={styles.barra}>
              <Link
                href={`/protocolo/${protocoloGerado}`}
                className={styles.btnPrimario}
              >
                Acompanhar protocolo
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className={styles.progresso}>
              <p className={styles.progressoTexto}>
                Passo {passo} de 4, {ROTULOS_PASSO[passo - 1]}
              </p>
              <ol className={styles.trilho} aria-label="Progresso do relato">
                {ROTULOS_PASSO.map((label, indice) => {
                  const num = (indice + 1) as 1 | 2 | 3 | 4;
                  return (
                    <li
                      key={label}
                      aria-current={passo === num ? 'step' : undefined}
                      className={`${styles.trilhoItem}${
                        passo === num
                          ? ` ${styles.trilhoAtivo}`
                          : passo > num
                            ? ` ${styles.trilhoFeito}`
                            : ''
                      }`}
                    >
                      <span className={styles.srOnly}>
                        {passo > num ? 'Concluído: ' : ''}
                        {label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* PASSO 1: TIPO (Toque 1 → avança direto para foto) */}
            {passo === 1 && (
              <section className={styles.card}>
                <h2 className={styles.pergunta}>O que você quer relatar?</h2>

                <div className={styles.lista}>
                  <button
                    type="button"
                    className={`${styles.opcao}${
                      tipo === 'boca' ? ` ${styles.opcaoSelecionada}` : ''
                    }`}
                    onClick={() => {
                      setTipo('boca');
                      setNivelAgua(null);
                      setPasso(2);
                    }}
                  >
                    <span className={styles.opcaoIcone}>
                      <IconeBoca />
                    </span>
                    <span className={styles.opcaoTexto}>
                      <span className={styles.opcaoTitulo}>Boca de lobo</span>
                      <span className={styles.opcaoDesc}>
                        Entupida, com lixo, areia ou entulho, ou grade quebrada
                      </span>
                    </span>
                    <span className={styles.opcaoSeta}>
                      <IconeSeta />
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`${styles.opcao}${
                      tipo === 'rua' ? ` ${styles.opcaoSelecionada}` : ''
                    }`}
                    onClick={() => {
                      setTipo('rua');
                      setCondicao(null);
                      setPontoSugerido(null);
                      setPontoConfirmado(false);
                      setPasso(2);
                    }}
                  >
                    <span className={styles.opcaoIcone}>
                      <IconeRua />
                    </span>
                    <span className={styles.opcaoTexto}>
                      <span className={styles.opcaoTitulo}>Rua alagada</span>
                      <span className={styles.opcaoDesc}>
                        As bocas de lobo a até 100 m entram para verificação
                      </span>
                    </span>
                    <span className={styles.opcaoSeta}>
                      <IconeSeta />
                    </span>
                  </button>
                </div>
              </section>
            )}

            {/* PASSO 2: FOTO (Foto selecionada → avança automaticamente para o local) */}
            {passo === 2 && (
              <>
                <section className={styles.card}>
                  <h2 className={styles.pergunta}>Tire a foto de um lugar seguro</h2>

                  <CapturaFoto
                    foto={foto}
                    onChange={(novaFoto) => {
                      setFoto(novaFoto);
                      if (novaFoto) {
                        setPasso(3);
                      }
                    }}
                  />
                </section>

                <div className={styles.barra}>
                  <button
                    type="button"
                    className={styles.btnSecundario}
                    onClick={() => setPasso(1)}
                  >
                    Voltar
                  </button>
                  {foto && (
                    <button
                      type="button"
                      className={styles.btnPrimario}
                      onClick={() => setPasso(3)}
                    >
                      Continuar
                    </button>
                  )}
                </div>
              </>
            )}

            {/* PASSO 3: LOCAL (Toque 2 → tocar no ponto da Calçada seleciona ponto_id direto) */}
            {passo === 3 && (
              <>
                <section className={styles.card}>
                  <div className={styles.linhaTitulo}>
                    <h2 className={styles.pergunta}>Onde fica o problema?</h2>
                    <button
                      type="button"
                      className={styles.btnGps}
                      onClick={pedirGps}
                      disabled={buscandoGps}
                    >
                      <IconeGps />
                      {buscandoGps ? 'Buscando…' : 'Usar GPS'}
                    </button>
                  </div>

                  {avisoGps && (
                    <div role="alert" className={`${styles.alerta} ${styles.alertaAviso}`}>
                      {avisoGps}
                    </div>
                  )}

                  {mostrarMapa && (
                    <div>
                      <p className={styles.texto} style={{ marginBottom: 8 }}>
                        {tipo === 'boca'
                          ? 'Toque no número da boca de lobo no mapa. Se não achar, toque no lugar exato.'
                          : 'Toque no mapa da Calçada onde a rua está alagada.'}
                      </p>
                      <MapaSeletorLocal
                        local={local}
                        pontos={pontosCalcada}
                        pontoSelecionadoId={
                          pontoSugerido && pontoConfirmado
                            ? pontoSugerido.id
                            : null
                        }
                        modoBoca={tipo === 'boca'}
                        onSelecionar={selecionarLocalMapa}
                        onSelecionarPonto={selecionarPontoDireto}
                      />
                    </div>
                  )}

                  {local ? (
                    <div className={`${styles.alerta} ${styles.alertaOk}`} aria-live="polite">
                      {nomeLocal}
                    </div>
                  ) : (
                    <div className={`${styles.alerta} ${styles.alertaNeutro}`} aria-live="polite">
                      {buscandoGps
                        ? 'Buscando sua localização… Você já pode tocar no mapa.'
                        : 'Marque o local no mapa para continuar.'}
                    </div>
                  )}

                  {/* Sugestão de ponto próximo (<= 30 m) quando veio via GPS ou clique livre */}
                  {tipo === 'boca' && buscandoPerto && (
                    <p className={styles.texto}>
                      Procurando boca de lobo cadastrada a até 30 m…
                    </p>
                  )}

                  {tipo === 'boca' &&
                    pontoSugerido &&
                    !pontoConfirmado &&
                    !buscandoPerto && (
                      <div className={styles.sugestao}>
                        <div className={styles.rotulo}>
                          Achamos uma boca de lobo a até 30 m. É esta?
                        </div>
                        <div>
                          <div className={styles.opcaoTitulo}>
                            {pontoSugerido.nome}
                          </div>
                          <div className={styles.opcaoDesc}>
                            {pontoSugerido.rua}
                            {typeof pontoSugerido.distanciaM === 'number'
                              ? `, a ${pontoSugerido.distanciaM} m`
                              : ''}
                          </div>
                        </div>
                        <div className={styles.acoes}>
                          <button
                            type="button"
                            className={styles.btnPrimario}
                            onClick={() => {
                              setPontoConfirmado(true);
                              setPasso(4);
                            }}
                          >
                            Sim, é esta
                          </button>
                          <button
                            type="button"
                            className={styles.btnSecundario}
                            onClick={() => {
                              setPontoConfirmado(false);
                              setPontoSugerido(null);
                            }}
                          >
                            Não é
                          </button>
                        </div>
                      </div>
                    )}
                </section>

                <div className={styles.barra}>
                  <button
                    type="button"
                    className={styles.btnSecundario}
                    onClick={() => setPasso(2)}
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    className={styles.btnPrimario}
                    disabled={!local}
                    onClick={() => setPasso(4)}
                  >
                    Continuar
                  </button>
                </div>
              </>
            )}

            {/* PASSO 4: CONDIÇÃO OU NÍVEL DA ÁGUA (Toque 3) + ENVIAR (Toque 4) */}
            {passo === 4 && (
              <>
                <section className={styles.card}>
                  {local && (
                    <div className={styles.localResumo}>
                      <span>{nomeLocal}</span>
                      <button
                        type="button"
                        className={styles.btnTexto}
                        onClick={() => setPasso(3)}
                      >
                        Trocar
                      </button>
                    </div>
                  )}

                  <h2 id="pergunta-estado" className={styles.pergunta}>
                    {tipo === 'boca'
                      ? 'Como está a boca de lobo?'
                      : 'Até onde a água chegou?'}
                  </h2>

                  <div
                    className={styles.lista}
                    role="group"
                    aria-labelledby="pergunta-estado"
                  >
                    {(tipo === 'boca' ? OPCOES_CONDICAO : OPCOES_NIVEL).map(
                      (op) => {
                        const marcado =
                          tipo === 'boca'
                            ? condicao === op.valor
                            : nivelAgua === op.valor;
                        return (
                          <button
                            key={op.valor}
                            type="button"
                            aria-pressed={marcado}
                            className={`${styles.opcao}${
                              marcado ? ` ${styles.opcaoSelecionada}` : ''
                            }`}
                            onClick={() =>
                              tipo === 'boca'
                                ? setCondicao(op.valor as Condicao)
                                : setNivelAgua(op.valor as NivelAgua)
                            }
                          >
                            <span className={styles.opcaoTexto}>
                              <span className={styles.opcaoTitulo}>{op.titulo}</span>
                              <span className={styles.opcaoDesc}>{op.desc}</span>
                            </span>
                            <span className={styles.radio} aria-hidden="true" />
                          </button>
                        );
                      }
                    )}
                  </div>

                  {!local && (
                    <div role="alert" className={`${styles.alerta} ${styles.alertaErro}`}>
                      Falta marcar o local. Volte ao passo 3 para enviar.
                    </div>
                  )}

                  {erroEnvio && (
                    <div role="alert" className={`${styles.alerta} ${styles.alertaErro}`}>
                      <p>{erroEnvio}</p>
                      <button
                        type="button"
                        className={styles.btnSecundario}
                        onClick={handleEnviar}
                        disabled={!podeEnviar || enviando}
                      >
                        Tentar de novo
                      </button>
                    </div>
                  )}
                </section>

                <div className={styles.barra}>
                  <button
                    type="button"
                    className={styles.btnSecundario}
                    onClick={() => setPasso(3)}
                    disabled={enviando}
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    className={styles.btnPrimario}
                    disabled={!podeEnviar}
                    onClick={handleEnviar}
                  >
                    {enviando ? 'Enviando…' : 'Enviar relato'}
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {passo === 1 && !protocoloGerado && !emDialogo && (
          <footer className={styles.rodape}>
            <span>Piloto Calçada, Salvador</span>
            <Link href="/">Ver mapa da Calçada</Link>
          </footer>
        )}
      </main>
    </div>
  );
}
