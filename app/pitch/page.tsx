import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { PitchDeck } from '@/components/pitch/PitchDeck';
import { lerPlacarNielsen } from '@/components/pitch/placarNielsen';
import styles from '@/components/pitch/pitch.module.css';

function placarDaQa(): ReturnType<typeof lerPlacarNielsen> {
  try {
    const texto = readFileSync(join(process.cwd(), 'docs', 'QA.md'), 'utf8');
    return lerPlacarNielsen(texto);
  } catch {
    return lerPlacarNielsen('');
  }
}

export const metadata: Metadata = {
  title: 'Pitch — DrenaPrev SSA (Piloto Calçada)',
  description:
    'Apresentação de 3 minutos do DrenaPrev SSA: priorização preventiva de bocas de lobo antes da chuva na Calçada, Salvador.',
};

export default function PitchPage() {
  return (
    <div className={styles.pagina}>
      <PitchDeck placar={placarDaQa()} />
    </div>
  );
}
