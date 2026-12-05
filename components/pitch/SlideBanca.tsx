import styles from './pitch.module.css';

const PERGUNTAS_BANCA = [
  {
    pergunta: 'Isso substitui a Seman, Limpurb ou Codesal?',
    resposta:
      'Não. O DrenaPrev SSA ordena a rotina preventiva antes da chuva: ajuda a priorizar quais pontos limpar primeiro e mostra o que ficará descoberto com as equipes existentes.',
  },
  {
    pergunta: 'Sem login no relato do cidadão, não vira spam ou foto falsa?',
    resposta:
      'Um dispositivo confirma o mesmo ponto no máximo 1 vez por dia (cookie). Relatos a até 30 m sugerem o ponto existente. O gestor valida ou invalida relatos com senha, e nenhuma foto fica pública antes de aprovada.',
  },
  {
    pergunta: 'Os dados do mapa são reais ou simulados?',
    resposta:
      'Os 40 pontos e o histórico na Calçada são simulados — sempre sinalizados na faixa da tela. A previsão de chuva (maior acumulado em 24h nas próximas 48h) é real, consultada na hora via Open-Meteo.',
  },
  {
    pergunta: 'De onde vieram os pesos 35 / 30 / 25 / 10?',
    resposta:
      'São hipóteses iniciais transparentes, concentradas em um arquivo de regras e ajustáveis pelo gestor. Cada ponto exibe o cálculo linha a linha no painel — sem caixa-preta.',
  },
  {
    pergunta: 'E se mandarem foto de rua alagada ou grade quebrada?',
    resposta:
      'Rua alagada marca as bocas de lobo a até 100 m como "para verificação" (com aviso fixo para não entrar na água). Grade quebrada vai para a fila separada de reparo estrutural, sem ocupar equipe de limpeza.',
  },
  {
    pergunta: 'Como evitar fechamento falso em campo sem estar no ponto?',
    resposta:
      'Na tela /campo, o fechamento com foto do depois só libera direto a até 50 m do ponto. Longe do local, exige o gestor logado e justificativa registrada.',
  },
  {
    pergunta: 'Precisa instalar sensores ou infraestrutura cara para testar?',
    resposta:
      'Não. Roda em navegador e celular com previsão pública, rotina de cadastro e fotos via QR code (re-codificadas em JPEG, removendo EXIF/GPS). O piloto mede 3 indicadores antes de escalar.',
  },
];

interface SlideBancaProps {
  onVoltar: () => void;
}

export function SlideBanca({ onVoltar }: SlideBancaProps) {
  return (
    <div className={styles.slideInner}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div className={`${styles.kicker} ${styles.kickerBanca}`}>
            Extra · Perguntas duras da banca
          </div>
          <h1 className={styles.headlineCompact}>
            Respostas diretas, sem promessa fora do escopo.
          </h1>
        </div>

        <button type="button" className={styles.btnSecondary} onClick={onVoltar}>
          ← Voltar (Esc / Q)
        </button>
      </div>

      <div className={styles.qaGrid}>
        {PERGUNTAS_BANCA.map((item) => (
          <div key={item.pergunta} className={styles.qaCard}>
            <div className={styles.qaQuestion}>{item.pergunta}</div>
            <p className={styles.qaAnswer}>{item.resposta}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
