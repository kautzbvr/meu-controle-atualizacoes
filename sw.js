// Guarda o app no aparelho para abrir rápido e também sem internet. Páginas e scripts: tenta a rede primeiro (para pegar
// versões novas) e cai para a cópia guardada. Dados do usuário NÃO passam por aqui (ficam no banco do aparelho e no Supabase).
const CACHE = 'meu-controle-web-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  )
})
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.pathname.includes('/apk/') || url.searchParams.has('v')) return // atualizações: sempre da rede
  if (url.origin !== self.location.origin) return // Supabase e outros: direto na rede
  e.respondWith(
    // a página em si sempre confere com o servidor, senão a versão nova demoraria a aparecer
    (req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req))
      .then((res) => {
        if (res.ok) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
        }
        return res
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./')))
  )
})
