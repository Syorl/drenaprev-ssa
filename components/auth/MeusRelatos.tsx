import { ConteudoMeusRelatos } from './ConteudoMeusRelatos';

export interface MeusRelatosProps {
  /** Esconde a moldura e o cabeçalho da página quando aberto dentro de um diálogo. */
  emDialogo?: boolean;
}

export function MeusRelatos({ emDialogo = false }: MeusRelatosProps) {
  return <ConteudoMeusRelatos emDialogo={emDialogo} />;
}

export default MeusRelatos;
