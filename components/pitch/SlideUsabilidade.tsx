import {
  FRASE_PENDENTE,
  formatarNota,
  type LinhaHeuristica,
} from './placarNielsen';
import styles from './pitch.module.css';

interface SlideUsabilidadeProps {
  linhas: LinhaHeuristica[];
}

export function SlideUsabilidade({ linhas }: SlideUsabilidadeProps) {
  return (
    <div className={styles.slideInner}>
      <div>
        <div className={styles.kicker}>07 · Heurísticas de Nielsen</div>
        <h1 className={`${styles.headline} ${styles.headlineWide}`}>
          Como avaliamos a usabilidade
        </h1>
        <p className={styles.lead}>
          Nota de 0 a 10 em cada heurística, no fim do ciclo de QA.
        </p>
      </div>

      <div className={styles.tabelaMoldura}>
        <table className={styles.tabela}>
          <caption className={styles.srOnly}>
            Placar das 10 heurísticas de Nielsen lido de docs/QA.md
          </caption>
          <thead>
            <tr>
              <th scope="col">Heurística</th>
              <th scope="col" className={styles.colNota}>
                Nota
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => (
              <tr key={linha.numero}>
                <th scope="row">
                  <span className={styles.heuristicaNum}>{linha.numero}</span>
                  {linha.nome}
                </th>
                <td className={styles.colNota}>
                  {linha.nota === null ? (
                    <span className={styles.pendente}>{FRASE_PENDENTE}</span>
                  ) : (
                    <span className={styles.notaValor}>{formatarNota(linha.nota)}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
