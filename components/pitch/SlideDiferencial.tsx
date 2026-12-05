'use client';

import { useState } from 'react';
import type { ResultadoRota } from '@/lib/tipos';
import { PONTOS_POR_EQUIPE } from '@/lib/rota';
import styles from './pitch.module.css';

interface SlideDiferencialProps {
  rotaBase: ResultadoRota;
  criticosBase: number;
  rotaComRelato: ResultadoRota;
  criticosComRelato: number;
}

export function SlideDiferencial({
  rotaBase,
  criticosBase,
  rotaComRelato,
  criticosComRelato,
}: SlideDiferencialProps) {
  const [modo, setModo] = useState<'base' | 'relato'>('base');

  const rota = modo === 'base' ? rotaBase : rotaComRelato;
  const totalCriticos = modo === 'base' ? criticosBase : criticosComRelato;
  const linhas = rota.curva.slice(0, 3);
  const ganhoSegundaEquipe =
    linhas.length >= 2 ? linhas[1].cobertos - linhas[0].cobertos : 0;

  return (
    <div className={styles.slideInner}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div className={styles.kicker}>05 · O diferencial</div>
          <h1 className={`${styles.headline} ${styles.headlineWide}`}>
            Mostrar os <span className={styles.accentRed}>descobertos</span> — e o que{' '}
            <span className={styles.accentBlue}>+1 equipe</span> resolve.
          </h1>
        </div>

        <div className={styles.toggleGroup} role="group" aria-label="Cenário da simulação">
          <button
            type="button"
            className={`${styles.toggleBtn} ${modo === 'base' ? styles.toggleBtnAtivo : ''}`}
            onClick={() => setModo('base')}
          >
            40 mm · {criticosBase} críticos
          </button>
          <button
            type="button"
            className={`${styles.toggleBtn} ${modo === 'relato' ? styles.toggleBtnAtivo : ''}`}
            onClick={() => setModo('relato')}
          >
            + relato Ponto 17 · {criticosComRelato} críticos
          </button>
        </div>
      </div>

      <div className={styles.curveBars}>
        {linhas.map((item) => {
          const pctCoberto =
            totalCriticos > 0 ? Math.round((item.cobertos / totalCriticos) * 100) : 100;
          const pctDescoberto = 100 - pctCoberto;
          const capacidade = item.equipes * PONTOS_POR_EQUIPE;

          return (
            <div key={item.equipes} className={styles.curveRow}>
              <div className={styles.curveRowTop}>
                <div>
                  <span className={styles.curveLabel}>
                    {item.equipes} {item.equipes === 1 ? 'equipe' : 'equipes'}
                  </span>
                  <span className={styles.curveCap}>
                    capacidade {capacidade} pontos/turno
                  </span>
                </div>

                <div className={styles.curveStats}>
                  <span className={styles.badgeCoberto}>
                    {item.cobertos} críticos cobertos
                  </span>
                  {item.descobertos > 0 ? (
                    <span className={styles.badgeDescoberto}>
                      {item.descobertos} descobertos
                    </span>
                  ) : (
                    <span className={styles.badgeZero}>0 descobertos</span>
                  )}
                </div>
              </div>

              <div className={styles.barTrack} aria-hidden="true">
                <div
                  className={styles.barCoberto}
                  style={{ width: `${pctCoberto}%` }}
                />
                {item.descobertos > 0 && (
                  <div
                    className={styles.barDescoberto}
                    style={{ width: `${pctDescoberto}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.grid3}>
        <div className={`${styles.card} ${styles.cardCritico}`}>
          <span className={styles.cardTag}>Sem esconder o limite</span>
          <div className={styles.cardTitle}>O que fica de fora aparece</div>
          <p className={styles.cardText}>
            Críticos além de {PONTOS_POR_EQUIPE} pontos por equipe viram lista explícita e
            anel pulsante no mapa.
          </p>
        </div>

        <div className={`${styles.card} ${styles.cardDestaque}`}>
          <span className={styles.cardTag}>Decisão de reforço</span>
          <div className={styles.cardTitle}>
            +1 equipe cobre +{ganhoSegundaEquipe} críticos
          </div>
          <p className={styles.cardText}>
            Antes da chuva, a gestão enxerga exatamente o ganho operacional de deslocar
            uma segunda equipe para o bairro.
          </p>
        </div>

        <div className={styles.card}>
          <span className={styles.cardTag}>Ordem inteligente</span>
          <div className={styles.cardTitle}>Nota escolhe, distância ordena</div>
          <p className={styles.cardText}>
            Os mais urgentes entram primeiro; a sequência de visita segue o vizinho mais
            próximo a partir da base.
          </p>
        </div>
      </div>
    </div>
  );
}
