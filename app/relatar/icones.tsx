// Ícones das opções do relato (traço simples, legíveis em 30 px).
const base = {
  viewBox: '0 0 32 32',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

/** Grelha de boca de lobo no meio-fio. */
export function IconeBoca() {
  return (
    <svg {...base}>
      <path d="M3 11h26" />
      <rect x="6" y="15" width="20" height="11" rx="2" />
      <path d="M11 15v11M16 15v11M21 15v11" />
    </svg>
  );
}

/** Rua com lâmina d'água. */
export function IconeRua() {
  return (
    <svg {...base}>
      <path d="M16 4c3 4.5 6 7.6 6 10.5a6 6 0 0 1-12 0C10 11.6 13 8.5 16 4Z" />
      <path d="M3 24c2.2 0 2.2-1.6 4.4-1.6S9.6 24 11.8 24s2.2-1.6 4.4-1.6S18.4 24 20.6 24s2.2-1.6 4.4-1.6S27.2 24 29 24" />
      <path d="M3 28.5c2.2 0 2.2-1.6 4.4-1.6s2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4 1.6" />
    </svg>
  );
}


export function IconeGps() {
  return (
    <svg {...base}>
      <circle cx="16" cy="16" r="6" />
      <path d="M16 3v5M16 24v5M3 16h5M24 16h5" />
    </svg>
  );
}

export function IconeSeta() {
  return (
    <svg {...base} className="opcao-seta">
      <path d="m12 7 9 9-9 9" />
    </svg>
  );
}
