'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';

/**
 * Número que conta de um valor ao outro quando muda (0 → 18 críticos).
 * Com "reduzir movimento" ligado, troca direto. O valor final fica em
 * aria-label para leitor de tela e testes não lerem um número no meio.
 */
export function NumeroAnimado({
  valor,
  className,
  testId,
}: {
  valor: number;
  className?: string;
  testId?: string;
}) {
  const reduzir = useReducedMotion();
  const [exibido, setExibido] = useState(valor);
  const anterior = useRef(valor);

  useEffect(() => {
    const de = anterior.current;
    anterior.current = valor;
    if (reduzir || de === valor) {
      setExibido(valor);
      return;
    }
    const controle = animate(de, valor, {
      duration: Math.min(1.1, 0.35 + Math.abs(valor - de) * 0.04),
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setExibido(Math.round(v)),
    });
    return () => controle.stop();
  }, [valor, reduzir]);

  return (
    <span className={className} data-testid={testId} data-valor={valor} aria-label={String(valor)}>
      {exibido}
    </span>
  );
}
