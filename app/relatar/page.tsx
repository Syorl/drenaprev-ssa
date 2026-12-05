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
import { AvisoSeguranca, CabecalhoCidadao } from '@/components/marca/Marca';
import {
  IconeBoca,
  IconeGps,
  IconeRua,
  IconeSeta,
} from './icones';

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

export default function RelatarPage() {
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
    <div className="cidadao-page">
      <CabecalhoCidadao />
      {/* Aviso fixo obrigatório */}
      <AvisoSeguranca />

      <main className="cidadao-container">
        <div className="cidadao-cabecalho">
          <h1>{protocoloGerado ? 'Relato enviado' : 'Enviar relato'}</h1>
          {!protocoloGerado && passo === 1 && (
            <p>
              Sem cadastro. Sua foto ajuda a ordenar a limpeza das bocas de
              lobo antes da chuva na Calçada.
            </p>
          )}
        </div>

        {protocoloGerado ? (
          <>
            <section className="cidadao-card" aria-live="polite">
              <span className="selo-status ok">✓ Recebemos sua foto</span>

              <div>
                <div className="meta-label" style={{ marginBottom: 6 }}>
                  Seu número de protocolo
                </div>
                <div className="protocolo-destaque">{protocoloGerado}</div>
              </div>

              <p className="texto-apoio">
                Guarde este código para acompanhar a situação do relato. A foto
                só fica visível ao público depois de aprovada pela equipe.
              </p>

              <button
                type="button"
                className="btn-secundario"
                onClick={copiarProtocolo}
              >
                {copiado ? '✓ Protocolo copiado' : 'Copiar protocolo'}
              </button>
              <button
                type="button"
                className="btn-secundario"
                onClick={reiniciar}
              >
                Enviar outro relato
              </button>
            </section>

            <div className="barra-acao">
              <Link
                href={`/protocolo/${protocoloGerado}`}
                scroll={false}
                className="btn-primario"
              >
                Acompanhar protocolo
              </Link>
            </div>
          </>
        ) : (
          <>
            {/* Indicador dos 4 passos */}
            <ol className="passos-barra" aria-label="Progresso do relato">
              {[
                { num: 1, label: 'Tipo' },
                { num: 2, label: 'Foto' },
                { num: 3, label: 'Local' },
                { num: 4, label: 'Estado' },
              ].map((p) => (
                <li
                  key={p.num}
                  aria-current={passo === p.num ? 'step' : undefined}
                  className={`passo-pill${
                    passo === p.num
                      ? ' ativo'
                      : passo > p.num
                        ? ' feito'
                        : ''
                  }`}
                >
                  {passo > p.num ? '✓ ' : `${p.num}. `}
                  {p.label}
                </li>
              ))}
            </ol>

            {/* PASSO 1: TIPO (Toque 1 → avança direto para foto) */}
            {passo === 1 && (
              <section className="cidadao-card">
                <h2>O que você quer relatar?</h2>

                <div className="lista-opcoes">
                  <button
                    type="button"
                    className={`opcao-grande${
                      tipo === 'boca' ? ' selecionada' : ''
                    }`}
                    onClick={() => {
                      setTipo('boca');
                      setNivelAgua(null);
                      setPasso(2);
                    }}
                  >
                    <span className="opcao-icone">
                      <IconeBoca />
                    </span>
                    <span className="opcao-texto">
                      <span className="opcao-titulo">Boca de lobo</span>
                      <span className="opcao-desc">
                        Entupida, com lixo, areia ou entulho, ou grade quebrada
                      </span>
                    </span>
                    <IconeSeta />
                  </button>

                  <button
                    type="button"
                    className={`opcao-grande${
                      tipo === 'rua' ? ' selecionada' : ''
                    }`}
                    onClick={() => {
                      setTipo('rua');
                      setCondicao(null);
                      setPontoSugerido(null);
                      setPontoConfirmado(false);
                      setPasso(2);
                    }}
                  >
                    <span className="opcao-icone">
                      <IconeRua />
                    </span>
                    <span className="opcao-texto">
                      <span className="opcao-titulo">Rua alagada</span>
                      <span className="opcao-desc">
                        As bocas de lobo a até 100 m entram para verificação
                      </span>
                    </span>
                    <IconeSeta />
                  </button>
                </div>
              </section>
            )}

            {/* PASSO 2: FOTO (Foto selecionada → avança automaticamente para o local) */}
            {passo === 2 && (
              <>
                <section className="cidadao-card">
                  <h2>Tire a foto de um lugar seguro</h2>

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

                <div className="barra-acao">
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setPasso(1)}
                  >
                    Voltar
                  </button>
                  {foto && (
                    <button
                      type="button"
                      className="btn-primario"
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
                <section className="cidadao-card">
                  <div className="linha-titulo">
                    <h2>Onde fica o problema?</h2>
                    <button
                      type="button"
                      className="btn-gps"
                      onClick={pedirGps}
                      disabled={buscandoGps}
                    >
                      <IconeGps />
                      {buscandoGps ? 'Buscando…' : 'Usar GPS'}
                    </button>
                  </div>

                  {avisoGps && (
                    <div role="alert" className="alerta alerta-aviso">
                      {avisoGps}
                    </div>
                  )}

                  {mostrarMapa && (
                    <div>
                      <p className="texto-apoio" style={{ marginBottom: 8 }}>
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
                    <div className="alerta alerta-ok" aria-live="polite">
                      ✓ {nomeLocal}
                    </div>
                  ) : (
                    <div className="alerta alerta-neutro" aria-live="polite">
                      {buscandoGps
                        ? 'Buscando sua localização… Você já pode tocar no mapa.'
                        : 'Marque o local no mapa para continuar.'}
                    </div>
                  )}

                  {/* Sugestão de ponto próximo (<= 30 m) quando veio via GPS ou clique livre */}
                  {tipo === 'boca' && buscandoPerto && (
                    <p className="texto-apoio">
                      Procurando boca de lobo cadastrada a até 30 m…
                    </p>
                  )}

                  {tipo === 'boca' &&
                    pontoSugerido &&
                    !pontoConfirmado &&
                    !buscandoPerto && (
                      <div className="sugestao-ponto">
                        <div className="rotulo">
                          Achamos uma boca de lobo a até 30 m. É esta?
                        </div>
                        <div>
                          <div className="opcao-titulo">
                            {pontoSugerido.nome}
                          </div>
                          <div className="opcao-desc">
                            {pontoSugerido.rua}
                            {typeof pontoSugerido.distanciaM === 'number'
                              ? `, a ${pontoSugerido.distanciaM} m`
                              : ''}
                          </div>
                        </div>
                        <div className="acoes">
                          <button
                            type="button"
                            className="btn-primario"
                            onClick={() => {
                              setPontoConfirmado(true);
                              setPasso(4);
                            }}
                          >
                            Sim, é esta
                          </button>
                          <button
                            type="button"
                            className="btn-secundario"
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

                <div className="barra-acao">
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setPasso(2)}
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    className="btn-primario"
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
                <section className="cidadao-card">
                  {/* Resumo compacto do local para conferência rápida */}
                  {local && (
                    <div className="local-resumo">
                      <span>{nomeLocal}</span>
                      <button
                        type="button"
                        className="btn-texto"
                        onClick={() => setPasso(3)}
                      >
                        Trocar
                      </button>
                    </div>
                  )}

                  <h2 id="pergunta-estado">
                    {tipo === 'boca'
                      ? 'Como está a boca de lobo?'
                      : 'Até onde a água chegou?'}
                  </h2>

                  <div
                    className="lista-opcoes"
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
                            className={`opcao-grande${
                              marcado ? ' selecionada' : ''
                            }`}
                            onClick={() =>
                              tipo === 'boca'
                                ? setCondicao(op.valor as Condicao)
                                : setNivelAgua(op.valor as NivelAgua)
                            }
                          >
                            <span className="opcao-texto">
                              <span className="opcao-titulo">{op.titulo}</span>
                              <span className="opcao-desc">{op.desc}</span>
                            </span>
                            <span className="opcao-radio" aria-hidden="true" />
                          </button>
                        );
                      }
                    )}
                  </div>

                  {!local && (
                    <div role="alert" className="alerta alerta-erro">
                      Falta marcar o local. Volte ao passo 3 para enviar.
                    </div>
                  )}

                  {erroEnvio && (
                    <div role="alert" className="alerta alerta-erro">
                      {erroEnvio}
                    </div>
                  )}
                </section>

                <div className="barra-acao">
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setPasso(3)}
                    disabled={enviando}
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    className="btn-primario"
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

        {passo === 1 && !protocoloGerado && (
          <footer className="cidadao-rodape">
            <span>Piloto Calçada, Salvador</span>
            <Link href="/">Ver mapa da Calçada</Link>
          </footer>
        )}
      </main>
    </div>
  );
}
