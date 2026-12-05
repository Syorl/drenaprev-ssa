'use client';

import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import styles from './auth.module.css';

interface SnackbarProps {
  mensagem: string | null;
  aoFechar: () => void;
  duracaoMs?: number;
}

export function Snackbar({
  mensagem,
  aoFechar,
  duracaoMs = 3500,
}: SnackbarProps) {
  useEffect(() => {
    if (!mensagem) return;
    const id = window.setTimeout(aoFechar, duracaoMs);
    return () => window.clearTimeout(id);
  }, [mensagem, duracaoMs, aoFechar]);

  if (!mensagem) return null;

  return (
    <div className={styles.snackbarWrap} role="status" aria-live="polite">
      <div className={styles.snackbar}>
        <CheckCircle2
          size={18}
          className={styles.snackbarIcon}
          aria-hidden="true"
        />
        <span className={styles.snackbarTexto}>{mensagem}</span>
        <button
          type="button"
          className={styles.snackbarFechar}
          onClick={aoFechar}
          aria-label="Fechar aviso"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
