import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const COOKIE_SESSAO = 'dp_sessao';

const PREFIXOS_PUBLICOS = [
  '/login',
  '/cadastro',
  '/pitch',
  '/qr',
  '/api/auth',
  '/api/previsao',
  '/_next/static',
  '/_next/image',
  '/brand',
  '/icons',
];

const CAMINHOS_EXATOS_PUBLICOS = new Set([
  '/manifest.webmanifest',
  '/manifest.json',
  '/sw.js',
  '/offline.html',
  '/favicon.ico',
  '/icon.svg',
  '/apple-icon.png',
  '/robots.txt',
  '/sitemap.xml',
]);

const EXTENSAO_ESTATICA =
  /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|mjs|map|woff|woff2|ttf|otf|txt|xml|webmanifest)$/i;

export function ehRotaPublica(pathname: string): boolean {
  if (CAMINHOS_EXATOS_PUBLICOS.has(pathname)) return true;
  if (EXTENSAO_ESTATICA.test(pathname)) return true;
  return PREFIXOS_PUBLICOS.some(
    (prefixo) => pathname === prefixo || pathname.startsWith(`${prefixo}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (ehRotaPublica(pathname)) {
    return NextResponse.next();
  }

  const sessao = request.cookies.get(COOKIE_SESSAO)?.value?.trim();
  if (sessao) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { erro: 'Faça login com seu CPF para acessar.' },
      { status: 401 },
    );
  }

  const loginUrl = new URL('/login', request.url);
  const destino = `${pathname}${search}`;
  loginUrl.searchParams.set('next', destino);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    /*
     * Aplica o proxy em todas as rotas, exceto arquivos internos do Next,
     * assets estáticos, manifest e service worker.
     */
    '/((?!_next/static|_next/image|brand/|icons/|favicon\\.ico|icon\\.svg|apple-icon\\.png|manifest\\.webmanifest|manifest\\.json|sw\\.js|offline\\.html).*)',
  ],
};
