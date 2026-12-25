// Modo offline do site: guarda o jogo no aparelho na primeira visita.
// Com internet, a página vem sempre da rede (versão mais recente) e a cópia guardada é renovada.
// Sem internet, ou se a rede demorar demais, abre a cópia guardada.
// O progresso salvo fica no localStorage e não passa por aqui.
const CACHE = 'entre-sombras-offline-v1';
const PAGINA = '/';
const ARQUIVOS = [
  '/manifest.json',
  '/icones/apple-touch-icon.png',
  '/icones/icon-192.png',
  '/icones/icon-512.png',
  '/icones/icon-512-maskable.png',
];
// Mesmo endereço do <link> de fontes do index.html.
const FONTES = 'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;900&family=Outfit:wght@400;500;600;700&display=swap';
const ESPERA_REDE = 5000;

async function guardarFontes(cache) {
  const css = await fetch(FONTES);
  if (!css.ok) return;
  const texto = await css.clone().text();
  const urls = [...new Set(texto.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || [])];
  await cache.addAll(urls);
  await cache.put(FONTES, css);
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([PAGINA, ...ARQUIVOS].map((u) => new Request(u, { cache: 'no-cache' })));
    // As fontes são opcionais: sem elas o jogo usa a letra padrão do aparelho.
    await guardarFontes(cache).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) {
      if (nome.startsWith('entre-sombras-offline-') && nome !== CACHE) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});

function redePrimeiro(e, chave) {
  const rede = (async () => {
    const resp = await fetch(e.request, { cache: 'no-cache' });
    if (resp.ok && !resp.redirected) {
      const cache = await caches.open(CACHE);
      await cache.put(chave, resp.clone()).catch(() => {});
    }
    return resp;
  })();
  // Mesmo que a cópia guardada responda antes, a renovação termina em segundo plano.
  e.waitUntil(rede.catch(() => {}));

  return (async () => {
    const guardada = await caches.match(chave, { cacheName: CACHE });
    if (!guardada) return rede;
    let relogio;
    const limite = new Promise((ok) => { relogio = setTimeout(() => ok(guardada), ESPERA_REDE); });
    const daRede = rede.then((resp) => (resp.status >= 500 ? guardada : resp), () => guardada);
    const resp = await Promise.race([daRede, limite]);
    clearTimeout(relogio);
    return resp;
  })();
}

async function guardadoPrimeiro(req) {
  return (await caches.match(req.url, { cacheName: CACHE })) || fetch(req);
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === self.location.origin) {
    if (url.pathname === '/' || url.pathname === '/index.html') e.respondWith(redePrimeiro(e, PAGINA));
    else if (ARQUIVOS.includes(url.pathname)) e.respondWith(redePrimeiro(e, url.pathname));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(guardadoPrimeiro(e.request));
  }
});
