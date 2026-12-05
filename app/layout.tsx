import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible_Mono, Roboto } from 'next/font/google';
import { RegistrarServiceWorker } from './registrar-sw';
import './globals.css';

// Roboto: o mesmo desenho familiar do Workspace. Zero continua liso.
const fonteTexto = Roboto({
  variable: '--font-texto',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

// Protocolos (DP-XXXXXX misturam letras e dígitos): na Atkinson Hyperlegible
// Mono o zero é cortado e não se confunde com a letra O.
const fonteCodigo = Atkinson_Hyperlegible_Mono({
  variable: '--font-codigo',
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
  themeColor: '#f6f8fc',
};

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${fonteTexto.variable} ${fonteCodigo.variable}`}
    >
      <body>
        {children}
        {modal}
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
