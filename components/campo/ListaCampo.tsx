'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import type { Cor, PontoAvaliado, RespostaPontos } from '@/lib/tipos';
import styles from './ListaCampo.module.css';

const HEX_COR: Record<Cor, string> = {
  critico: '#d93025',
  atencao: '#e37400',
  controlado: '#188038',
  reparo: '#9334e6',
};

const LABEL_COR: Record<Cor, string> = {
  critico: 'Crítico',
  atencao: 'Atenção',
  controlado: 'Controlado',
  reparo: 'Reparo',
};

export function ListaCampo({ emDialogo = false }: { emDialogo?: boolean }) {
  const [pontos, setPontos] = useState<PontoAvaliado[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const onFocus = () => setReloadTick((n) => n + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let ativo = true;

    async function carregar() {
      try {
        const res = await fetch('/api/pontos?chuva=40&mare=0', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Falha ao carregar pontos (HTTP ${res.status})`);
        }
        const data = (await res.json()) as RespostaPontos;
        if (!ativo) return;
        setErroCarga(null);
        setPontos(data.pontos);
      } catch (err) {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErroCarga(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os pontos.'
        );
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void carregar();
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [reloadTick]);

  const ordenados = [...pontos].sort((a, b) => {
    const aFechado = a.avaliacao.limpoRecente ? 1 : 0;
    const bFechado = b.avaliacao.limpoRecente ? 1 : 0;
    if (aFechado !== bFechado) return aFechado - bFechado;
    return b.avaliacao.nota - a.avaliacao.nota || a.id - b.id;
  });

  return (
    <div className={emDialogo ? styles.paginaDialogo : styles.page}>
      {!emDialogo && (
        <div className="faixa-simulado">
          <span className="faixa-simulado-tag">
            <span className="faixa-simulado-dot" />
            Dados simulados — piloto Calçada
          </span>
          <span className="faixa-simulado-sub">Equipe de campo</span>
        </div>
      )}

      {!emDialogo && (
      <header className={styles.topbar}>
        <Link href="/" className={styles.voltar} aria-label="Voltar ao mapa">
          <ArrowLeft size={22} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <div className={styles.brandWrap}>
          <div className={styles.brandTitle}>DrenaPrev SSA · Campo</div>
          <div className={styles.brandSub}>
            Escolha um ponto para registrar a limpeza
          </div>
        </div>
        <nav className={styles.navLinks} aria-label="Navegação">
          <Link href="/relatorio" className={styles.navBtn}>
            Relatório
          </Link>
          <Link href="/" className={styles.navBtn}>
            Mapa
          </Link>
        </nav>
      </header>
      )}

      <main className={styles.container}>
        <div className={styles.headerBlock}>
          <h1>Pontos prioritários na Calçada</h1>
          <p>
            Toque em um ponto para tirar a foto do depois, confirmar o GPS e
            fechar o atendimento.
          </p>
        </div>

        {carregando ? (
          <div
            className={styles.lista}
            aria-busy="true"
            aria-label="Carregando lista de pontos"
          >
            <div className={styles.esqueletoLinha} />
            <div className={styles.esqueletoLinha} />
            <div className={styles.esqueletoLinha} />
            <div className={styles.esqueletoLinha} />
          </div>
        ) : erroCarga ? (
          <div role="alert" className={styles.alerta}>
            <span>{erroCarga}</span>
            <button
              type="button"
              className={styles.btnSecundario}
              onClick={() => {
                setErroCarga(null);
                setCarregando(true);
                setReloadTick((n) => n + 1);
              }}
            >
              Tentar novamente
            </button>
          </div>
        ) : ordenados.length === 0 ? (
          <div className={styles.vazio}>
            <p>Nenhum ponto apareceu na lista da Calçada.</p>
            <button
              type="button"
              className={styles.btnSecundario}
              onClick={() => {
                setCarregando(true);
                setReloadTick((n) => n + 1);
              }}
            >
              Tentar de novo
            </button>
          </div>
        ) : (
          <div className={styles.lista}>
            {ordenados.map((p) => {
              const fechado = p.avaliacao.limpoRecente;
              const cor: Cor = p.avaliacao.cor;
              return (
                <Link
                  key={p.id}
                  href={`/campo/${p.id}`}
                  className={`${styles.pontoLink} ${
                    fechado ? styles.pontoLinkFechado : ''
                  }`}
                >
                  <div className={styles.pontoLeft}>
                    <div
                      className={styles.pontoDot}
                      style={{ background: HEX_COR[cor] }}
                    >
                      {fechado ? (
                        <Check size={18} strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        `#${p.id}`
                      )}
                    </div>
                    <div>
                      <div className={styles.pontoNome}>{p.nome}</div>
                      <div className={styles.pontoRua}>{p.rua}</div>
                    </div>
                  </div>

                  <div className={styles.pontoRight}>
                    <span className={`badge-cor ${cor}`}>
                      {LABEL_COR[cor]}
                    </span>
                    <span
                      className={styles.nota}
                      style={{ color: HEX_COR[cor] }}
                    >
                      Nota {p.avaliacao.nota}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
