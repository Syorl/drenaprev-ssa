import type { MetadataRoute } from 'next';

// start_url é /relatar: quem instala o app no celular é o cidadão que chegou
// pelo QR code (o gestor usa o painel no computador/projetor). Assim o ícone
// na tela inicial abre direto no envio de foto. Os atalhos levam a equipe de
// campo e a consulta de protocolo sem passar pelo relato.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'DrenaPrev SSA — Relatos de drenagem',
    short_name: 'DrenaPrev',
    description:
      'Envie foto de boca de lobo entupida ou rua alagada na Calçada e acompanhe pelo protocolo. Piloto com dados simulados.',
    lang: 'pt-BR',
    dir: 'ltr',
    start_url: '/relatar',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#eef3f6',
    theme_color: '#0b3a53',
    categories: ['utilities', 'government'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      { src: '/brand/drenaprev-simbolo.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    shortcuts: [
      {
        name: 'Enviar relato',
        url: '/relatar',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'Equipe de campo',
        url: '/campo',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
      },
    ],
  };
}
