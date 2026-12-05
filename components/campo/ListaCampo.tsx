'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Cor, PontoAvaliado, RespostaPontos } from '@/lib/tipos';
import {
  lerExecucoesMock,
  obterPontosAvaliadosCampoMock,
} from '@/lib/mock-campo';
import styles from './ListaCampo.module.css';

const HEX_COR: Record<Cor, string> = {
  critico: '#dc2626',
  atencao: '#ea580c',
  controlado: '#16a34a',
  reparo: '#7c3aed',
};

const LABEL_COR: Record<Cor, string> = {
  critico: 'Crítico',
  atencao: 'Atenção',
  controlado: 'Controlado',
  reparo: 'Reparo',
};

export function ListaCampo() {
  const [pontos, setPontos] = useState<PontoAvaliado[]>([]);
  const [fechadosIds, setFechadosIds] = useState<Set<number>>(new Set());
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      const execs = lerExecucoesMock();
      const ids = new Set(Object.keys(execs).map(Number));
      try {
        const res = await fetch('/api/pontos?chuva=40&mare=0', {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('API indisponível');
        const data = (await res.json()) as RespostaPontos;
        if (!ativo) return;
        setPontos(data.pontos);
      } catch {
        if (!ativo) return;
        const mock = obterPontosAvaliadosCampoMock(40, false);
        setPontos(mock.pontos);
      } finally {
        if (ativo) {
          setFechadosIds(ids);
          setCarregando(false);
        }
      }
    }

    void carregar();
    return () => {
      ativo = false;
    };
  }, []);

  const ordenados = [...pontos].sort((a, b) => {
    const aFechado = fechadosIds.has(a.id) || a.avaliacao.limpoRecente ? 1 : 0;
    const bFechado = fechadosIds.has(b.id) || b.avaliacao.limpoRecente ? 1 : 0;
    if (aFechado !== bFechado) return aFechado - bFechado;
    return b.avaliacao.nota - a.avaliacao.nota || a.id - b.id;
  });

  return (
    <div className={styles.page}>
      <div className="faixa-simulado">
        <span className="faixa-simulado-tag">
          <span className="faixa-simulado-dot" />
          Dados simulados — piloto Calçada
        </span>
        <span className="faixa-simulado-sub">Equipe de campo</span>
      </div>

      <header className={styles.topbar}>
        <div className={styles.brandWrap}>
          <div className={styles.logo} aria-hidden="true">
            DP
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>
              DrenaPrev SSA · Campo
            </div>
            <div style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>
              Escolha um ponto para registrar a limpeza
            </div>
          </div>
        </div>
        <nav className={styles.navLinks}>
          <Link href="/relatorio" className={styles.navBtn}>
            Relatório
          </Link>
          <Link href="/" className={styles.navBtn}>
            Mapa
          </Link>
        </nav>
      </header>

      <main className={styles.container}>
        <div className={styles.headerBlock}>
          <h1>Pontos prioritários na Calçada</h1>
          <p>
            Toque em um ponto para tirar a foto do depois, confirmar o GPS e
            fechar o atendimento.
          </p>
        </div>

        {carregando ? (
          <p style={{ fontWeight: 700, color: 'var(--text-muted)' }}>
            Carregando lista de pontos...
          </p>
        ) : (
          <div className={styles.lista}>
            {ordenados.map((p) => {
              const fechado = fechadosIds.has(p.id);
              const cor: Cor = fechado ? 'controlado' : p.avaliacao.cor;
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
                      {fechado ? '✓' : `#${p.id}`}
                    </div>
                    <div>
                      <div className={styles.pontoNome}>{p.nome}</div>
                      <div className={styles.pontoRua}>{p.rua}</div>
                    </div>
                  </div>

                  <div className={styles.pontoRight}>
                    <span className={`badge-cor ${cor}`}>
                      {fechado ? 'Fechado' : LABEL_COR[cor]}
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
