import type { Metadata } from 'next';
import { PitchDeck } from '@/components/pitch/PitchDeck';

export const metadata: Metadata = {
  title: 'Pitch — DrenaPrev SSA (Piloto Calçada)',
  description:
    'Apresentação de 3 minutos do DrenaPrev SSA: priorização preventiva de bocas de lobo antes da chuva na Calçada, Salvador.',
};

export default function PitchPage() {
  return <PitchDeck />;
}
