'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, FileText, Plus, RefreshCw, Search } from 'lucide-react';
import type { StatusRelatoCidadao } from '@/lib/tipos';
import { descricaoStatusRelato, rotuloStatusRelato } from '@/lib/cpf';
import { listarMeusRelatos, type RelatoMeu } from '@/lib/mock-auth';
import { CabecalhoCidadao } from '@/components/marca/Marca';
import { Snackbar } from './Snackbar';
import styles from './meus-relatos.module.css';

export interface ConteudoMeusRelatosProps {
  /** Quando true, oculta cabeçalho e rodapé de página para renderizar dentro de Dialogo. */
  emDialogo?: boolean;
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

function rotuloCondicao(condicao?: string | null): string | null {
  switch (condicao) {
    case 'areia_entulho':
      return 'Areia ou entulho';
    case 'lixo':
      return 'Lixo ou folhas';
    case 'obstrucao_total':
      return 'Obstrução total';
    case 'grade_quebrada':
      return 'Grade quebrada';
    default:
      return null;
  }
}

function rotuloNivelAgua(nivel?: string | null): string | null {
  switch (nivel) {
    case 'baixo':
      return 'Água baixa';
    case 'medio':
      return 'Água média';
    case 'alto':
      return 'Água alta';
    default:
      return null;
  }
}

function classeStatus(status: StatusRelatoCidadao): string {
  switch (status) {
    case 'em_analise':
      return styles.statusEmAnalise;
    case 'validado':
      return styles.statusValidado;
    case 'atendido':
      return styles.statusAtendido;
    case 'invalidado':
      return styles.statusInvalidado;
  }
}

function resumoRelato(r: RelatoMeu): string {
  const partes: string[] = [
    r.tipo === 'boca' ? 'Boca de lobo' : 'Rua alagada',
  ];
  const detalhe =
    r.tipo === 'boca'
      ? rotuloCondicao(r.condicao)
      : rotuloNivelAgua(r.nivelAgua);
  if (detalhe) partes.push(detalhe);
  if (r.pontoNome) {
    partes.push(r.pontoRua ? `${r.pontoNome} (${r.pontoRua})` : r.pontoNome);
  } else if (r.pontoRua) {
    partes.push(r.pontoRua);
  }
  return partes.join(' · ');
}

function EsqueletoLista() {
  return (
    <section
      className={styles.listaCard}
      aria-busy="true"
      aria-label="Carregando lista de relatos"
    >
      {[1, 2, 3].map((idx) => (
        <div key={idx} className={styles.esqueletoItem}>
          <div className={styles.esqueletoTopo}>
            <div
              className={styles.esqueletoBloco}
              style={{ width: 112, height: 18 }}
            />
            <div
              className={styles.esqueletoBloco}
              style={{ width: 84, height: 24, borderRadius: 999 }}
            />
          </div>
          <div
            className={styles.esqueletoBloco}
            style={{ width: '78%', height: 16 }}
          />
          <div
            className={styles.esqueletoBloco}
            style={{ width: '52%', height: 14 }}
          />
        </div>
      ))}
    </section>
  );
}

export function ConteudoMeusRelatos({
  emDialogo = false,
}: ConteudoMeusRelatosProps) {
  const router = useRouter();
  const [relatos, setRelatos] = useState<RelatoMeu[]>([]);
  const [origem, setOrigem] = useState<'api' | 'mock' | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [buscaProtocolo, setBuscaProtocolo] = useState('');
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const carregar = useCallback(
    async (mostrarAviso = false) => {
      setCarregando(true);
      setErro(null);
      const res = await listarMeusRelatos();
      if (!res.ok) {
        if (res.naoAutenticado) {
          router.replace('/login?next=%2Fmeus-relatos');
          return;
        }
        setErro(res.erro);
        setCarregando(false);
        return;
      }
      setRelatos(res.relatos);
      setOrigem(res.origem);
      setCarregando(false);
      if (mostrarAviso) {
        setSnackbar('Lista de relatos atualizada.');
      }
    },
    [router],
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      void carregar(false);
    }, 0);
    return () => window.clearTimeout(id);
  }, [carregar]);

  function handleBuscarProtocolo(e: React.FormEvent) {
    e.preventDefault();
    const codigo = buscaProtocolo.trim().toUpperCase();
    if (!codigo) return;
    router.push(`/protocolo/${encodeURIComponent(codigo)}`);
  }

  async function copiarProtocolo(codigo: string) {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(codigo);
      setSnackbar(`Protocolo ${codigo} copiado.`);
    } catch {
      // ignora se o navegador bloquear clipboard
    }
  }

  const miolo = (
    <>
      <div className={styles.topoAcoes}>
        <div>
          {emDialogo ? (
            <h2 className={styles.dialogoTitulo}>Meus relatos</h2>
          ) : (
            <h1 className={styles.titulo}>Meus relatos</h1>
          )}
          <p className={styles.subtitulo}>
            Protocolos vinculados ao seu CPF e situação atualizada do
            atendimento.
          </p>
        </div>

        <div className={styles.acoesDireita}>
          <button
            type="button"
            className={styles.btnAtualizar}
            onClick={() => void carregar(true)}
            disabled={carregando}
            aria-label="Atualizar lista de relatos"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Atualizar
          </button>
          <Link href="/relatar" className={styles.btnNovo}>
            <Plus size={18} aria-hidden="true" />
            Novo relato
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleBuscarProtocolo}
        className={styles.buscaForm}
        role="search"
        aria-label="Consultar por código de protocolo"
      >
        <div className={styles.buscaWrap}>
          <Search size={17} className={styles.buscaIcon} aria-hidden="true" />
          <input
            type="search"
            value={buscaProtocolo}
            onChange={(e) => setBuscaProtocolo(e.target.value)}
            placeholder="Consultar código de protocolo (ex.: DP-84721A)"
            aria-label="Código de protocolo"
            className={styles.buscaInput}
          />
        </div>
        <button type="submit" className={styles.btnBuscar}>
          Consultar
        </button>
      </form>

      {origem === 'mock' && (
        <div className={styles.notaMock} role="status">
          Exibindo relatos de demonstração local enquanto o histórico real
          conecta.
        </div>
      )}

      {carregando ? (
        <EsqueletoLista />
      ) : erro ? (
        <div role="alert" className={styles.alertaErro}>
          <span>{erro}</span>
          <span className={styles.erroSub}>
            Verifique sua conexão e tente atualizar a lista.
          </span>
          <button
            type="button"
            className={styles.btnTentar}
            onClick={() => void carregar(false)}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Tentar de novo
          </button>
        </div>
      ) : relatos.length === 0 ? (
        <section className={styles.estadoCard}>
          <span className={styles.vazioIconeWrap} aria-hidden="true">
            <FileText size={22} />
          </span>
          <h2>Você ainda não enviou nenhum relato</h2>
          <p>
            Quando você registrar uma boca de lobo obstruída ou rua alagada, o
            protocolo, a data e o andamento vão aparecer aqui.
          </p>
          <Link href="/relatar" className={styles.btnNovo}>
            <Plus size={18} aria-hidden="true" />
            Enviar primeiro relato
          </Link>
        </section>
      ) : (
        <section className={styles.listaCard} aria-label="Lista de relatos">
          <ul className={styles.lista}>
            {relatos.map((relato) => (
              <li
                key={`${relato.id}-${relato.protocolo}`}
                className={styles.item}
              >
                <div className={styles.itemRow}>
                  <div className={styles.itemTopo}>
                    <div className={styles.protocoloGrupo}>
                      <Link
                        href={`/protocolo/${encodeURIComponent(relato.protocolo)}`}
                        className={styles.protocoloLink}
                      >
                        {relato.protocolo}
                      </Link>
                      <button
                        type="button"
                        className={styles.btnCopiar}
                        onClick={() => void copiarProtocolo(relato.protocolo)}
                        aria-label={`Copiar protocolo ${relato.protocolo}`}
                        title="Copiar protocolo"
                      >
                        <Copy size={14} aria-hidden="true" />
                      </button>
                    </div>
                    <span
                      className={`${styles.statusBadge} ${classeStatus(
                        relato.status,
                      )}`}
                    >
                      {rotuloStatusRelato(relato.status)}
                    </span>
                  </div>

                  <div className={styles.itemResumo}>{resumoRelato(relato)}</div>

                  <div className={styles.itemDesc}>
                    {descricaoStatusRelato(relato.status)}
                  </div>

                  <div className={styles.itemMeta}>
                    <span>Enviado em {formatarDataHora(relato.criadoEm)}</span>
                    <Link
                      href={`/protocolo/${encodeURIComponent(relato.protocolo)}`}
                      className={styles.verDetalhes}
                    >
                      Ver protocolo
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );

  if (emDialogo) {
    return (
      <div className={styles.dialogoRoot}>
        {miolo}
        <Snackbar mensagem={snackbar} aoFechar={() => setSnackbar(null)} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <CabecalhoCidadao />

      <main className={styles.container}>
        {miolo}

        <footer className={styles.rodape}>
          <span>Piloto Calçada · Salvador</span>
          <Link href="/" className={styles.rodapeLink}>
            Ver mapa da Calçada
          </Link>
        </footer>
      </main>

      <Snackbar mensagem={snackbar} aoFechar={() => setSnackbar(null)} />
    </div>
  );
}
