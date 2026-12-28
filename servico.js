/* Service worker: guarda o jogo no aparelho e entrega sempre a versão mais nova que conseguir.
   VERSAO e ARQUIVOS são preenchidos ao compilar (vite.config.ts). */
const PREFIXO = 'vila-palavra-'; // o endereço é dividido com outros sites: só mexe no que é do jogo
const CACHE = PREFIXO + '2321b11bbc91';
const ARQUIVOS = ["assets/index-f4uw9HBn.js", "assets/estilo-BoR-W6qS.js", "assets/supabase-CZ5XZhZG.js", "assets/estilo-CXH25XBW.css", "icone-192.png", "icone-512.png", "icone-apple-180.png", "icone-cheio-512.png", "manifest.webmanifest"];
const INICIO = new URL('./', self.registration.scope).href;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['./', ...ARQUIVOS].map((a) => new Request(a, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((todos) =>
        Promise.all(todos.filter((n) => n.startsWith(PREFIXO) && n !== CACHE).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  );
});

/** A página vem da rede; sem internet ou com ela lenta, a guardada. */
async function pagina() {
  const guardada = await caches.match(INICIO, { cacheName: CACHE });
  const daRede = fetch(INICIO, { cache: 'no-cache' });
  if (!guardada) return daRede;
  const demorou = new Promise((ok) => setTimeout(ok, 4000, guardada));
  return Promise.race([daRede.then((r) => (r.ok ? r : guardada)).catch(() => guardada), demorou]);
}

self.addEventListener('fetch', (e) => {
  const { request: r } = e;
  if (r.method !== 'GET' || !r.url.startsWith(INICIO)) return; // o Supabase e os outros sites passam direto
  const caminho = r.url.slice(INICIO.length).split(/[?#]/)[0];
  if (r.mode === 'navigate') {
    // A página de autorização recebe senha: nunca é guardada nem respondida por aqui.
    if (caminho === '' || caminho === 'index.html') e.respondWith(pagina());
    return;
  }
  if (ARQUIVOS.includes(caminho))
    e.respondWith(caches.match(r, { cacheName: CACHE }).then((a) => a ?? fetch(r)));
});
