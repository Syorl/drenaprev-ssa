import {
  BONUS_CONFIRMACAO,
  DIAS_LIMPO_RECENTE,
  DIAS_SEM_LIMPEZA,
  LIMITE_ATENCAO,
  LIMITE_CRITICO,
  MM_OBSTRUCAO_CRITICA,
  PONTOS_CONDICAO,
  PONTOS_HISTORICO,
  TETO_ESTADO,
} from '@/lib/indice';
import styles from './pitch.module.css';

export function SlideNota() {
  return (
    <div className={styles.slideInner}>
      <div>
        <div className={styles.kicker}>04 · Como a nota funciona</div>
        <h1 className={`${styles.headline} ${styles.headlineWide}`}>
          Nota de 0 a 100 — transparente e explicada ponto a ponto.
        </h1>
      </div>

      <div className={styles.weightBar} aria-label="Composição da nota até 100 pontos">
        <div className={`${styles.weightSeg} ${styles.segChuva}`}>Chuva 35</div>
        <div className={`${styles.weightSeg} ${styles.segHistorico}`}>Histórico 30</div>
        <div className={`${styles.weightSeg} ${styles.segEstado}`}>Estado 25</div>
        <div className={`${styles.weightSeg} ${styles.segTempo}`}>10</div>
      </div>

      <div className={styles.grid4}>
        <div className={styles.card}>
          <span className={styles.cardTag}>Previsão 24h</span>
          <div className={`${styles.scorePoints} ${styles.accentBlue}`}>35 pts</div>
          <div className={styles.cardTitle}>Chuva prevista</div>
          <p className={styles.cardText}>
            0 mm: <strong>0</strong> · até 10 mm: <strong>+10</strong> · até 30 mm:{' '}
            <strong>+20</strong> · acima de 30 mm: <strong>+35</strong>.
          </p>
        </div>

        <div className={styles.card}>
          <span className={styles.cardTag}>Recorrência</span>
          <div className={`${styles.scorePoints} ${styles.accentAmber}`}>
            {PONTOS_HISTORICO.cronico} pts
          </div>
          <div className={styles.cardTitle}>Histórico do ponto</div>
          <p className={styles.cardText}>
            Sem registro: <strong>{PONTOS_HISTORICO.sem}</strong> · eventual:{' '}
            <strong>+{PONTOS_HISTORICO.eventual}</strong> · recorrente:{' '}
            <strong>+{PONTOS_HISTORICO.recorrente}</strong> · crônico:{' '}
            <strong>+{PONTOS_HISTORICO.cronico}</strong>.
          </p>
        </div>

        <div className={styles.card}>
          <span className={styles.cardTag}>Relato válido</span>
          <div className={`${styles.scorePoints} ${styles.accentRed}`}>
            {TETO_ESTADO} pts
          </div>
          <div className={styles.cardTitle}>Estado atual</div>
          <p className={styles.cardText}>
            Areia/entulho <strong>+{PONTOS_CONDICAO.areia_entulho}</strong>, lixo{' '}
            <strong>+{PONTOS_CONDICAO.lixo}</strong>, obstrução total{' '}
            <strong>+{PONTOS_CONDICAO.obstrucao_total}</strong> (+{BONUS_CONFIRMACAO} por
            confirmação extra, teto {TETO_ESTADO}).
          </p>
        </div>

        <div className={styles.card}>
          <span className={styles.cardTag}>Rotina e relevo</span>
          <div className={`${styles.scorePoints} ${styles.accentGreen}`}>10 pts</div>
          <div className={styles.cardTitle}>Tempo e maré</div>
          <p className={styles.cardText}>
            Mais de <strong>{DIAS_SEM_LIMPEZA} dias</strong> sem limpeza:{' '}
            <strong>+5</strong>. <strong>Maré alta</strong> em ponto baixo:{' '}
            <strong>+5</strong>.
          </p>
        </div>
      </div>

      <div className={styles.rulesRow}>
        <div className={styles.rulePill}>
          <div className={styles.ruleHeader}>
            <span className={styles.dot} style={{ background: '#8b5cf6' }} />
            1. Reparo estrutural
          </div>
          <p className={styles.ruleDesc}>
            Grade quebrada ou dano físico vai para fila separada — não ocupa equipe de
            limpeza.
          </p>
        </div>

        <div className={styles.rulePill}>
          <div className={styles.ruleHeader}>
            <span className={styles.dot} style={{ background: '#22c55e' }} />
            2. Limpo recente
          </div>
          <p className={styles.ruleDesc}>
            Limpo há ≤{DIAS_LIMPO_RECENTE} dias sem relato posterior fica controlado
            (verde).
          </p>
        </div>

        <div className={styles.rulePill}>
          <div className={styles.ruleHeader}>
            <span className={styles.dot} style={{ background: '#ef4444' }} />
            3. Crítico (≥{LIMITE_CRITICO})
          </div>
          <p className={styles.ruleDesc}>
            Nota ≥{LIMITE_CRITICO} ou obstrução total com &gt;{MM_OBSTRUCAO_CRITICA} mm
            previstos.
          </p>
        </div>

        <div className={styles.rulePill}>
          <div className={styles.ruleHeader}>
            <span className={styles.dot} style={{ background: '#f97316' }} />
            4. Atenção ({LIMITE_ATENCAO}–{LIMITE_CRITICO - 1})
          </div>
          <p className={styles.ruleDesc}>
            Preenche a rota só se sobrar capacidade após atender os críticos.
          </p>
        </div>
      </div>
    </div>
  );
}
