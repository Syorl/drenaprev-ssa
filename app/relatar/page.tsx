'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Condicao, NivelAgua } from '@/lib/tipos';
import {
  buscarPontoProximoMock,
  gerarProtocoloMock,
  salvarRelatoMock,
} from '@/lib/mock';
import { CapturaFoto, type FotoProcessada } from '@/components/CapturaFoto';
import { MapaSeletorLocal } from '@/components/MapaSeletorLocal';

type TipoRelato = 'boca' | 'rua';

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

function extrairPontoSugerido(raw: unknown): PontoSugerido | null {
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
    return {
      id: candidato.id,
      nome: candidato.nome,
      rua: candidato.rua,
      distanciaM:
        typeof candidato.distanciaM === 'number'
          ? Math.round(candidato.distanciaM)
          : undefined,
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
  const [erroGps, setErroGps] = useState<string | null>(null);
  const [mostrarMapa, setMostrarMapa] = useState(false);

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

  async function verificarPontoProximo(lat: number, lng: number) {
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
      if (!res.ok) throw new Error('API indisponível');
      const data = (await res.json()) as unknown;
      setPontoSugerido(extrairPontoSugerido(data));
    } catch {
      const mockPerto = buscarPontoProximoMock(lat, lng, 30);
      setPontoSugerido(mockPerto);
    } finally {
      setBuscandoPerto(false);
    }
  }

  function definirLocal(coords: { lat: number; lng: number }) {
    setLocal(coords);
    setErroGps(null);
    void verificarPontoProximo(coords.lat, coords.lng);
  }

  function pedirGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErroGps(
        'Seu aparelho não disponibilizou o GPS. Toque no mapa abaixo para marcar o local.'
      );
      setMostrarMapa(true);
      return;
    }
    setBuscandoGps(true);
    setErroGps(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuscandoGps(false);
        definirLocal({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setBuscandoGps(false);
        setErroGps(
          'Não foi possível obter o GPS. Toque no mapa abaixo para indicar o local exato.'
        );
        setMostrarMapa(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }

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

      if (res.status === 409) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          mensagem?: string;
        };
        setErroEnvio(
          body.mensagem ||
            body.error ||
            'Este aparelho já enviou uma confirmação para este ponto hoje.'
        );
        return;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as { protocolo: string };
      setProtocoloGerado(data.protocolo);
    } catch {
      // Fallback local enquanto POST /api/relatos não está integrado na branch
      const protocolo = gerarProtocoloMock();
      salvarRelatoMock({
        protocolo,
        tipo,
        status: 'valido',
        criadoEm: new Date().toISOString(),
        fotoAprovada: false,
        condicao: condicao ?? undefined,
        nivelAgua: nivelAgua ?? undefined,
        pontoNome:
          pontoSugerido && pontoConfirmado ? pontoSugerido.nome : undefined,
      });
      setProtocoloGerado(protocolo);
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
    setErroGps(null);
    setMostrarMapa(false);
    setProtocoloGerado(null);
    setCopiado(false);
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

            {/* PASSO 1: TIPO */}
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

                <button
                  type="button"
                  className="btn-primario"
                  disabled={!tipo}
                  onClick={() => setPasso(2)}
                >
                  Continuar para foto →
                </button>
              </section>
            )}

            {/* PASSO 2: FOTO */}
            {passo === 2 && (
              <section className="cidadao-card">
                <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>
                  Tire uma foto de um local seguro
                </h2>

                <CapturaFoto foto={foto} onChange={setFoto} />

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setPasso(1)}
                    style={{ flex: 1 }}
                  >
                    ← Voltar
                  </button>
                  <button
                    type="button"
                    className="btn-primario"
                    disabled={!foto}
                    onClick={() => setPasso(3)}
                    style={{ flex: 2 }}
                  >
                    Continuar para local →
                  </button>
                </div>
              </section>
            )}

            {/* PASSO 3: LOCAL */}
            {passo === 3 && (
              <section className="cidadao-card">
                <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>
                  Onde fica o problema?
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-primario"
                    onClick={pedirGps}
                    disabled={buscandoGps}
                  >
                    {buscandoGps
                      ? 'Obtendo GPS...'
                      : '📍 Usar minha localização (GPS)'}
                  </button>

                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setMostrarMapa((v) => !v)}
                  >
                    {mostrarMapa
                      ? 'Ocultar mapa'
                      : '🗺️ Marcar tocando no mapa'}
                  </button>
                </div>

                {erroGps && (
                  <div
                    role="alert"
                    style={{
                      background: '#ffedd5',
                      border: '1.5px solid #f97316',
                      color: '#9a3412',
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    {erroGps}
                  </div>
                )}

                {mostrarMapa && (
                  <div>
                    <p
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--text-secondary)',
                        marginBottom: 8,
                        fontWeight: 600,
                      }}
                    >
                      Toque no mapa para posicionar o pino no local:
                    </p>
                    <MapaSeletorLocal
                      local={local}
                      onSelecionar={definirLocal}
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
                    ✓ Local selecionado: {local.lat.toFixed(5)},{' '}
                    {local.lng.toFixed(5)}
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
                    Selecione a localização por GPS ou tocando no mapa para
                    habilitar o envio.
                  </div>
                )}

                {/* Sugestão de ponto próximo (<= 30 m) */}
                {tipo === 'boca' && buscandoPerto && (
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Verificando se há boca de lobo cadastrada a até 30 m...
                  </p>
                )}

                {tipo === 'boca' && pontoSugerido && !buscandoPerto && (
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
                        className={
                          pontoConfirmado ? 'btn-primario' : 'btn-secundario'
                        }
                        onClick={() => setPontoConfirmado(true)}
                        style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                      >
                        {pontoConfirmado
                          ? '✓ Sim, confirmado'
                          : 'Sim, é este ponto'}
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
                    ← Voltar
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

            {/* PASSO 4: CONDIÇÃO OU NÍVEL DA ÁGUA */}
            {passo === 4 && (
              <section className="cidadao-card">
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
                    ← Voltar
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
