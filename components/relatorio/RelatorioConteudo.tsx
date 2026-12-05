'use client';

import { RelatorioImprimivel } from '@/components/campo/RelatorioImprimivel';

/** Conteúdo de /relatorio. Em diálogo, some o cabeçalho da página. */
export function RelatorioConteudo({ emDialogo = false }: { emDialogo?: boolean }) {
  return <RelatorioImprimivel emDialogo={emDialogo} />;
}
