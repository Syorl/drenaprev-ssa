'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CabecalhoCidadao } from '@/components/marca/Marca';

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
  const [erroRede, setErroRede] = useState(false);

  useEffect(() => {
    if (!codigo) return;
    let ativo = true;

    async function buscar() {
      setCarregando(true);
      setNaoEncontrado(false);
      setErroRede(false);
      try {
        const res = await fetch(
          `/api/relatos/${encodeURIComponent(codigo)}`,
          { cache: 'no-store' }
        );
        if (res.status === 404) {
          if (ativo) setNaoEncontrado(true);
          return;
        }
        if (!res.ok) throw new Error('Erro na API');
        const json = (await res.json()) as RespostaProtocolo;
        if (!ativo) return;
        setDados(json);
      } catch {
        if (ativo) setErroRede(true);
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
      <CabecalhoCidadao />

      <main className="cidadao-container">
        <div className="cidadao-cabecalho">
          <h1>Situação do protocolo</h1>
          <p>Acompanhamento vinculado ao seu acesso com CPF.</p>
        </div>

        <section className="cidadao-card" aria-live="polite" aria-busy={carregando}>
          <div className="protocolo-destaque">{codigo || '—'}</div>

          {carregando ? (
            <p className="texto-apoio" style={{ textAlign: 'center', padding: '12px 0' }}>
              Consultando o protocolo…
            </p>
          ) : erroRede ? (
            <div role="alert" className="alerta alerta-erro">
              Não foi possível consultar agora. Verifique a internet e recarregue
              a página.
            </div>
          ) : naoEncontrado || !dados ? (
            <div role="alert" className="alerta alerta-erro">
              Protocolo não encontrado. Confira se o código está igual ao
              recebido (ex.:{' '}
              <span style={{ whiteSpace: 'nowrap' }}>DP-XXXXXX</span>).
            </div>
          ) : (
            <>
              <span
                className={`selo-status ${dados.status === 'valido' ? 'ok' : 'erro'}`}
              >
                {dados.status === 'valido'
                  ? '✓ Válido na priorização'
                  : '✕ Invalidado pela equipe'}
              </span>

              <div className="meta-grid">
                <div className="meta-card">
                  <div className="meta-label">Tipo</div>
                  <div className="meta-valor">
                    {dados.tipo === 'boca' ? 'Boca de lobo' : 'Rua alagada'}
                  </div>
                </div>

                <div className="meta-card">
                  <div className="meta-label">Foto</div>
                  <div className="meta-valor">
                    {dados.fotoAprovada ? '✓ Aprovada' : 'Em revisão'}
                  </div>
                </div>

                <div className="meta-card" style={{ gridColumn: '1 / -1' }}>
                  <div className="meta-label">Registrado em</div>
                  <div className="meta-valor">
                    {formatarDataHora(dados.criadoEm)}
                  </div>
                </div>
              </div>

              <p className="texto-apoio">
                {dados.status === 'valido'
                  ? 'Seu relato já entra no cálculo de prioridade para ordenar a rotina de limpeza na Calçada.'
                  : 'Este relato foi invalidado na triagem e não altera a nota do ponto.'}
              </p>
            </>
          )}

          <Link href="/" className="btn-secundario">
            Ver mapa da Calçada
          </Link>
        </section>

        <div className="barra-acao">
          <Link href="/relatar" className="btn-primario">
            Enviar novo relato
          </Link>
        </div>
      </main>
    </div>
  );
}
