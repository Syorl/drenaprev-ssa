'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Check, X } from 'lucide-react';
import styles from '@/app/relatar/superficie.module.css';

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

export function ConsultaProtocolo({
  emDialogo = false,
}: {
  emDialogo?: boolean;
}) {
  const params = useParams<{ codigo: string }>();
  const codigo = decodeURIComponent(params?.codigo ?? '');

  const [dados, setDados] = useState<RespostaProtocolo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [erroRede, setErroRede] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!codigo) {
      setCarregando(false);
      return;
    }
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
  }, [codigo, tentativa]);

  return (
    <div className={emDialogo ? styles.paginaDialogo : styles.page}>
      {!emDialogo && (
        <header className={styles.topbar}>
          <Link href="/relatar" className={styles.voltar} aria-label="Voltar">
            <ArrowLeft size={22} strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <h1 className={styles.tituloBarra}>Situação do protocolo</h1>
        </header>
      )}

      <main className={styles.conteudo}>
        <p className={styles.intro}>Consulta pública, sem login.</p>

        <section className={styles.card} aria-live="polite" aria-busy={carregando}>
          <div className={styles.protocolo}>{codigo || '—'}</div>

          {carregando ? (
            <div aria-busy="true" aria-label="Consultando o protocolo">
              <div className={styles.esqueletoLinha} />
              <div className={styles.esqueletoLinhaCurta} style={{ marginTop: 10 }} />
              <div className={styles.esqueletoBloco} style={{ marginTop: 16 }} />
            </div>
          ) : !codigo ? (
            <div className={styles.vazio}>
              <p>Informe um protocolo para consultar a situação do relato.</p>
              <Link href="/relatar" className={styles.btnSecundario}>
                Enviar relato
              </Link>
            </div>
          ) : erroRede ? (
            <div role="alert" className={`${styles.alerta} ${styles.alertaErro}`}>
              <p>
                Não foi possível consultar agora. Verifique a internet e recarregue
                a página.
              </p>
              <button
                type="button"
                className={styles.btnSecundario}
                onClick={() => setTentativa((n) => n + 1)}
              >
                Tentar de novo
              </button>
            </div>
          ) : naoEncontrado || !dados ? (
            <div role="alert" className={`${styles.alerta} ${styles.alertaErro}`}>
              <p>
                Protocolo não encontrado. Confira se o código está igual ao
                recebido (ex.:{' '}
                <span style={{ whiteSpace: 'nowrap' }}>DP-XXXXXX</span>).
              </p>
              <button
                type="button"
                className={styles.btnSecundario}
                onClick={() => setTentativa((n) => n + 1)}
              >
                Tentar de novo
              </button>
            </div>
          ) : (
            <>
              <span
                className={`${styles.status} ${
                  dados.status === 'valido' ? styles.statusOk : styles.statusErro
                }`}
              >
                {dados.status === 'valido' ? (
                  <Check size={18} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                )}
                {dados.status === 'valido'
                  ? 'Válido na priorização'
                  : 'Invalidado pela equipe'}
              </span>

              <div className={styles.metaLista}>
                <div className={styles.metaLinha}>
                  <span>Tipo</span>
                  <strong>
                    {dados.tipo === 'boca' ? 'Boca de lobo' : 'Rua alagada'}
                  </strong>
                </div>
                <div className={styles.metaLinha}>
                  <span>Foto</span>
                  <strong>
                    {dados.fotoAprovada ? 'Aprovada' : 'Em revisão'}
                  </strong>
                </div>
                <div className={styles.metaLinha}>
                  <span>Registrado em</span>
                  <strong>{formatarDataHora(dados.criadoEm)}</strong>
                </div>
              </div>

              <p className={styles.texto}>
                {dados.status === 'valido'
                  ? 'Seu relato já entra no cálculo de prioridade para ordenar a rotina de limpeza na Calçada.'
                  : 'Este relato foi invalidado na triagem e não altera a nota do ponto.'}
              </p>
            </>
          )}

          <Link href="/" className={styles.btnSecundario}>
            Ver mapa da Calçada
          </Link>
        </section>

        <div className={styles.barra}>
          <Link href="/relatar" className={styles.btnPrimario}>
            Enviar novo relato
          </Link>
        </div>
      </main>
    </div>
  );
}
