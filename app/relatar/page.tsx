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

  return (
    <div className="cidadao-page">
      {/* Aviso fixo obrigatório */}
      <div className="aviso-seguranca" role="alert">
        ⚠ Não entre na água nem se arrisque pela foto.
      </div>

      <div className="faixa-simulado">
        <span className="faixa-simulado-tag">
          <span className="faixa-simulado-dot" />
          Dados simulados — piloto Calçada
        </span>
        <Link
          href="/"
          style={{ textDecoration: 'underline', fontWeight: 800 }}
        >
          Ver mapa
        </Link>
      </div>

      <main className="cidadao-container">
        <header>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 900 }}>
            DrenaPrev SSA · Enviar relato
          </h1>
          <p
            style={{
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              marginTop: 4,
            }}
          >
            Sem cadastro. Sua foto ajuda a ordenar a rotina de limpeza antes da
            chuva na Calçada.
          </p>
        </header>

        {protocoloGerado ? (
          <section className="cidadao-card" aria-live="polite">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                color: '#166534',
                background: '#dcfce7',
                border: '1.5px solid #22c55e',
                padding: '8px 12px',
                borderRadius: 10,
                fontWeight: 800,
                fontSize: '0.92rem',
              }}
            >
              ✓ Relato enviado com sucesso
            </div>

            <div>
              <div className="meta-label" style={{ marginBottom: 6 }}>
                Seu número de protocolo
              </div>
              <div className="protocolo-destaque">{protocoloGerado}</div>
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Guarde este código para acompanhar a situação do seu relato. A
              foto só fica visível ao público depois de aprovada pela equipe.
            </p>

            <button
              type="button"
              className="btn-secundario"
              onClick={copiarProtocolo}
            >
              {copiado ? '✓ Protocolo copiado' : 'Copiar protocolo'}
            </button>

            <Link
              href={`/protocolo/${protocoloGerado}`}
              className="btn-primario"
            >
              Acompanhar situação do protocolo
            </Link>

            <button
              type="button"
              className="btn-secundario"
              onClick={reiniciar}
            >
              Enviar outro relato
            </button>
          </section>
        ) : (
          <>
            {/* Indicador dos 4 passos */}
            <div className="passos-barra" aria-label="Progresso do relato">
              {[
                { num: 1, label: '1. Tipo' },
                { num: 2, label: '2. Foto' },
                { num: 3, label: '3. Local' },
                { num: 4, label: '4. Estado' },
              ].map((p) => (
                <div
                  key={p.num}
                  className={`passo-pill${
                    passo === p.num
                      ? ' ativo'
                      : passo > p.num
                        ? ' feito'
                        : ''
                  }`}
                >
                  {p.label}
                </div>
              ))}
            </div>

            {/* PASSO 1: TIPO (Toque 1 → avança direto para foto) */}
            {passo === 1 && (
              <section className="cidadao-card">
                <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>
                  O que você quer relatar?
                </h2>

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
                  <span className="opcao-icone" aria-hidden="true">
                    🕳️
                  </span>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: '1rem' }}>
                      Boca de lobo
                    </div>
                    <div
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Entupida, com lixo, areia/entulho ou grade quebrada
                    </div>
                  </div>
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
                  <span className="opcao-icone" aria-hidden="true">
                    💧
                  </span>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: '1rem' }}>
                      Rua alagada
                    </div>
                    <div
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Marca bocas de lobo num raio de 100 m para verificação
                    </div>
                  </div>
                </button>
              </section>
            )}

            {/* PASSO 2: FOTO (Foto selecionada → avança automaticamente para o local) */}
            {passo === 2 && (
              <section className="cidadao-card">
                <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>
                  Tire uma foto de um local seguro
                </h2>

                <CapturaFoto
                  foto={foto}
                  onChange={(novaFoto) => {
                    setFoto(novaFoto);
                    if (novaFoto) {
                      setPasso(3);
                    }
                  }}
                />

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setPasso(1)}
                    style={{ flex: 1 }}
                  >
                    ← Voltar
                  </button>
                  {foto && (
                    <button
                      type="button"
                      className="btn-primario"
                      onClick={() => setPasso(3)}
                      style={{ flex: 2 }}
                    >
                      Continuar para local →
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* PASSO 3: LOCAL (Toque 2 → tocar no ponto da Calçada seleciona ponto_id direto) */}
            {passo === 3 && (
              <section className="cidadao-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>
                    Onde fica o problema?
                  </h2>
                  <button
                    type="button"
                    className="btn-atalho"
                    onClick={pedirGps}
                    disabled={buscandoGps}
                    style={{
                      padding: '6px 10px',
                      fontSize: '0.78rem',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {buscandoGps ? 'Buscando GPS...' : '📍 Tentar GPS'}
                  </button>
                </div>

                {avisoGps && (
                  <div
                    role="alert"
                    style={{
                      background: '#ffedd5',
                      border: '2px solid #f97316',
                      color: '#9a3412',
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: '0.88rem',
                      fontWeight: 800,
                    }}
                  >
                    {avisoGps}
                  </div>
                )}

                {mostrarMapa && (
                  <div>
                    <p
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--text-secondary)',
                        marginBottom: 8,
                        fontWeight: 700,
                      }}
                    >
                      {tipo === 'boca'
                        ? 'Toque em um ponto numerado da Calçada para selecioná-lo direto (ou toque no mapa):'
                        : 'Toque no mapa da Calçada onde a rua está alagada:'}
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
                  <div
                    style={{
                      background: '#dcfce7',
                      border: '1.5px solid #22c55e',
                      color: '#166534',
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                    }}
                  >
                    ✓ Local selecionado:{' '}
                    {pontoSugerido && pontoConfirmado
                      ? `${pontoSugerido.nome} (${pontoSugerido.rua})`
                      : `${local.lat.toFixed(5)}, ${local.lng.toFixed(5)}`}
                  </div>
                ) : (
                  <div
                    style={{
                      background: '#f1f5f9',
                      border: '1.5px dashed #94a3b8',
                      color: '#475569',
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                    }}
                  >
                    {buscandoGps
                      ? 'Verificando localização por GPS... Você também já pode tocar direto no mapa.'
                      : 'Toque no mapa da Calçada para marcar o local e habilitar o envio.'}
                  </div>
                )}

                {/* Sugestão de ponto próximo (<= 30 m) quando veio via GPS ou clique livre */}
                {tipo === 'boca' && buscandoPerto && (
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Verificando se há boca de lobo cadastrada a até 30 m...
                  </p>
                )}

                {tipo === 'boca' &&
                  pontoSugerido &&
                  !pontoConfirmado &&
                  !buscandoPerto && (
                    <div
                      style={{
                        background: '#eff6ff',
                        border: '2px solid #2563eb',
                        borderRadius: 12,
                        padding: 14,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          color: '#1e3a8a',
                        }}
                      >
                        Ponto encontrado a até 30 m — É este ponto?
                      </div>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '1rem' }}>
                          {pontoSugerido.nome}
                        </div>
                        <div
                          style={{
                            fontSize: '0.85rem',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {pontoSugerido.rua}
                          {typeof pontoSugerido.distanciaM === 'number'
                            ? ` · a ${pontoSugerido.distanciaM} m`
                            : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn-primario"
                          onClick={() => {
                            setPontoConfirmado(true);
                            setPasso(4);
                          }}
                          style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                        >
                          Sim, é este ponto
                        </button>
                        <button
                          type="button"
                          className="btn-secundario"
                          onClick={() => {
                            setPontoConfirmado(false);
                            setPontoSugerido(null);
                          }}
                          style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                        >
                          Não é este
                        </button>
                      </div>
                    </div>
                  )}

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setPasso(2)}
                    style={{ flex: 1 }}
                  >
                    ← Foto
                  </button>
                  <button
                    type="button"
                    className="btn-primario"
                    disabled={!local}
                    onClick={() => setPasso(4)}
                    style={{ flex: 2 }}
                  >
                    Continuar →
                  </button>
                </div>
              </section>
            )}

            {/* PASSO 4: CONDIÇÃO OU NÍVEL DA ÁGUA (Toque 3) + ENVIAR (Toque 4) */}
            {passo === 4 && (
              <section className="cidadao-card">
                {/* Resumo compacto do local e foto para conferência rápida */}
                {local && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      background: '#eff6ff',
                      border: '1.5px solid #93c5fd',
                      borderRadius: 10,
                      padding: '8px 12px',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      color: '#1e3a8a',
                    }}
                  >
                    <span>
                      📍{' '}
                      {pontoSugerido && pontoConfirmado
                        ? `${pontoSugerido.nome} — ${pontoSugerido.rua}`
                        : `Local na Calçada (${local.lat.toFixed(4)}, ${local.lng.toFixed(4)})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPasso(3)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#1d4ed8',
                        fontWeight: 800,
                        textDecoration: 'underline',
                        fontSize: '0.8rem',
                        flexShrink: 0,
                      }}
                    >
                      Trocar
                    </button>
                  </div>
                )}

                <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>
                  {tipo === 'boca'
                    ? 'Qual é a condição da boca de lobo?'
                    : 'Qual é o nível da água na rua?'}
                </h2>

                {tipo === 'boca' ? (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                  >
                    {OPCOES_CONDICAO.map((op) => (
                      <button
                        key={op.valor}
                        type="button"
                        className={`opcao-grande${
                          condicao === op.valor ? ' selecionada' : ''
                        }`}
                        onClick={() => setCondicao(op.valor)}
                        style={{ padding: 14 }}
                      >
                        <div>
                          <div style={{ fontWeight: 900, fontSize: '0.98rem' }}>
                            {op.titulo}
                          </div>
                          <div
                            style={{
                              fontSize: '0.82rem',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {op.desc}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                  >
                    {OPCOES_NIVEL.map((op) => (
                      <button
                        key={op.valor}
                        type="button"
                        className={`opcao-grande${
                          nivelAgua === op.valor ? ' selecionada' : ''
                        }`}
                        onClick={() => setNivelAgua(op.valor)}
                        style={{ padding: 14 }}
                      >
                        <div>
                          <div style={{ fontWeight: 900, fontSize: '0.98rem' }}>
                            {op.titulo}
                          </div>
                          <div
                            style={{
                              fontSize: '0.82rem',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {op.desc}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {!local && (
                  <div
                    role="alert"
                    style={{
                      background: '#fee2e2',
                      border: '1.5px solid #ef4444',
                      color: '#991b1b',
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    Falta definir o local. Volte ao passo 3 para enviar.
                  </div>
                )}

                {erroEnvio && (
                  <div
                    role="alert"
                    style={{
                      background: '#fee2e2',
                      border: '1.5px solid #ef4444',
                      color: '#991b1b',
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                    }}
                  >
                    {erroEnvio}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setPasso(3)}
                    disabled={enviando}
                    style={{ flex: 1 }}
                  >
                    ← Local
                  </button>
                  <button
                    type="button"
                    className="btn-primario"
                    disabled={!podeEnviar}
                    onClick={handleEnviar}
                    style={{ flex: 2 }}
                  >
                    {enviando ? 'Enviando relato...' : 'Enviar relato'}
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
