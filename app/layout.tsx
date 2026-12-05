import type { Metadata, Viewport } from 'next';
import {
  Atkinson_Hyperlegible_Mono,
  Atkinson_Hyperlegible_Next,
} from 'next/font/google';
import { RegistrarServiceWorker } from './registrar-sw';
import './globals.css';

// Atkinson Hyperlegible foi desenhada para baixa visão: letras que não se
// confundem (I/l/1, O/0) — boa no sol do celular, no projetor e nos protocolos.
const fonteTexto = Atkinson_Hyperlegible_Next({
  variable: '--font-texto',
  subsets: ['latin'],
  display: 'swap',
});

const fonteNumero = Atkinson_Hyperlegible_Mono({
  variable: '--font-numero',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DrenaPrev SSA — Piloto Calçada',
  description:
    'Priorização preventiva de limpeza de bocas de lobo antes da chuva — piloto simulado na Calçada, Salvador.',
  applicationName: 'DrenaPrev SSA',
  appleWebApp: {
    capable: true,
    title: 'DrenaPrev',
    statusBarStyle: 'default',
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#0b3a53',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      className={`${fonteTexto.variable} ${fonteNumero.variable}`}
    >
      <body>
        {children}
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
