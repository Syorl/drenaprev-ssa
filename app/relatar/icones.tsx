import { ChevronRight, Grid3x3, LocateFixed, Waves } from 'lucide-react';

const icone = {
  size: 22,
  strokeWidth: 1.75,
  'aria-hidden': true as const,
};

export function IconeBoca() {
  return <Grid3x3 {...icone} />;
}

export function IconeRua() {
  return <Waves {...icone} />;
}

export function IconeGps() {
  return <LocateFixed {...icone} size={18} />;
}

export function IconeSeta() {
  return <ChevronRight {...icone} size={20} />;
}
