'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { lerRelatoMock } from '@/lib/mock';

interface RespostaProtocolo {
  protocolo: string;
  tipo: 'boca' | 'rua';
  status: 'valido' | 'invalidado';
  criadoEm: string;
  fotoAprovada: boolean;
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

export function ConsultaProtocolo() {
  const params = useParams<{ codigo: string }>();
  const codigo = decodeURIComponent(params?.codigo ?? '');

  const [dados, setDados] = useState<RespostaProtocolo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);

  useEffect(() => {
    if (!codigo) return;
    let ativo = true;

    async function buscar() {
      setCarregando(true);
      setNaoEncontrado(false);
      try {
        const res = await fetch(
          `/api/relatos/${encodeURIComponent(codigo)}`,
          { cache: 'no-store' }
        );
        if (res.status === 404) {
          const mock = lerRelatoMock(codigo);
          if (!ativo) return;
          if (mock) {
            setDados({
              protocolo: mock.protocolo,
              tipo: mock.tipo,
              status: mock.status,
              criadoEm: mock.criadoEm,
              fotoAprovada: mock.fotoAprovada,
            });
          } else {
            setNaoEncontrado(true);
          }
          return;
        }
        if (!res.ok) throw new Error('Erro na API');
        const json = (await res.json()) as RespostaProtocolo;
        if (!ativo) return;
        setDados(json);
      } catch {
        const mock = lerRelatoMock(codigo);
        if (!ativo) return;
        if (mock) {
          setDados({
            protocolo: mock.protocolo,
            tipo: mock.tipo,
            status: mock.status,
            criadoEm: mock.criadoEm,
            fotoAprovada: mock.fotoAprovada,
          });
        } else {
          setNaoEncontrado(true);
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    buscar();
    return () => {
      ativo = false;
    };
  }, [codigo]);

  return (
    <div className="cidadao-page">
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
            Situação do protocolo
          </h1>
          <p
            style={{
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              marginTop: 4,
            }}
          >
            Consulta pública sem login — DrenaPrev SSA
          </p>
        </header>

        <section className="cidadao-card">
          <div className="protocolo-destaque">{codigo || '—'}</div>

          {carregando ? (
            <p
              style={{
                textAlign: 'center',
                fontWeight: 700,
                color: 'var(--text-muted)',
                padding: '12px 0',
              }}
            >
              Consultando situação do protocolo...
            </p>
          ) : naoEncontrado || !dados ? (
            <div
              style={{
                background: '#fee2e2',
                border: '1.5px solid #ef4444',
                color: '#991b1b',
                borderRadius: 10,
                padding: 14,
                fontWeight: 700,
              }}
            >
              Protocolo não encontrado. Verifique se o código foi digitado
              corretamente (ex.: DP-XXXXXX).
            </div>
          ) : (
            <>
              <div className="meta-grid">
                <div className="meta-card">
                  <div className="meta-label">Tipo</div>
                  <div className="meta-valor">
                    {dados.tipo === 'boca' ? 'Boca de lobo' : 'Rua alagada'}
                  </div>
                </div>

                <div className="meta-card">
                  <div className="meta-label">Situação</div>
                  <div
                    className="meta-valor"
                    style={{
                      color:
                        dados.status === 'valido' ? '#166534' : '#991b1b',
                    }}
                  >
                    {dados.status === 'valido'
                      ? '✓ Válido na priorização'
                      : '✕ Invalidado pela equipe'}
                  </div>
                </div>

                <div className="meta-card">
                  <div className="meta-label">Registrado em</div>
                  <div className="meta-valor">
                    {formatarDataHora(dados.criadoEm)}
                  </div>
                </div>

                <div className="meta-card">
                  <div className="meta-label">Foto enviada</div>
                  <div className="meta-valor">
                    {dados.fotoAprovada
                      ? '✓ Aprovada'
                      : 'Em revisão pela equipe'}
                  </div>
                </div>
              </div>

              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {dados.status === 'valido'
                  ? 'Seu relato já entra no cálculo de prioridade para ordenar a rotina preventiva de limpeza na Calçada.'
                  : 'Este relato foi marcado como invalidado na triagem e não altera a nota do ponto.'}
              </p>
            </>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link href="/relatar" className="btn-primario">
              Enviar novo relato
            </Link>
            <Link href="/" className="btn-secundario">
              Abrir mapa da Calçada
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
