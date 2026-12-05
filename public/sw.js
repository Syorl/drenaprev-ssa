/* DrenaPrev SSA — service worker mínimo.
 * Guarda só arquivos estáticos (JS/CSS com hash, fontes, ícones e a marca)
 * e a página offline. Nunca guarda /api nem páginas com dados.
 */
const VERSAO = 'drenaprev-v1';
const PRECACHE = [
  '/offline.html',
  '/brand/drenaprev-simbolo.svg',
  '/icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSAO).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

function ehEstatico(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/brand/')
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Outros domínios (mapas, previsão) e a API passam direto pela rede.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (ehEstatico(url)) {
    // Arquivos com hash não mudam: cache primeiro, rede se faltar.
    event.respondWith(
      caches.open(VERSAO).then(async (cache) => {
        const salvo = await cache.match(req);
        if (salvo) return salvo;
        const resp = await fetch(req);
        if (resp.ok) cache.put(req, resp.clone());
        return resp;
      })
    );
    return;
  }

  if (req.mode === 'navigate') {
    // Páginas sempre da rede; sem conexão, mostra a página offline.
    event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
  }
});
