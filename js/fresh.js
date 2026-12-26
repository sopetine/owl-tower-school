// Новая версия игры: браузер сам замечает её и загружает. Посреди игры или прогулки ничего не прерывается: обновление ждёт выхода в меню.
import { storagePrefix } from './core/storage.js';
const freshKey = storagePrefix + 'fresh';
const LOCAL = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname), HERE = new URL('.', location.href).href;
export function fresh(idle, tell) {
  let ready = false, busy = false; const go = () => { if (!ready || busy || !idle() || Date.now() - (sessionStorage[freshKey] ?? 0) < 15000) return; busy = true; sessionStorage[freshKey] = Date.now(); tell(); setTimeout(() => location.reload(), 900); }; setInterval(go, 1500);
  const sw = navigator.serviceWorker, had = sw?.controller; let reg;
  // С офлайн-копией: новый sw.js сам скачивает изменившиеся файлы, потом страница перезагружается
  if (sw && !/^(localhost|127\.)/.test(location.hostname)) { sw.register('sw.js').then(r => { reg = r; r.update().catch(() => {}); }).catch(() => {}); if (had) sw.addEventListener('controllerchange', () => { ready = true; }); }
  // Без неё: сверяем дату каждого загруженного файла с сервером и заново берём то, что изменилось
  const stamp = r => r.headers.get('last-modified') ?? r.headers.get('etag'), look = async () => {
    if (ready || document.hidden) return; if (reg) reg.update().catch(() => {}); if (had) return;
    const L = [location.href.split(/[?#]/)[0], ...new Set(performance.getEntriesByType('resource').map(e => e.name.split('#')[0]).filter(u => u.startsWith(HERE) && /\.(js|css)(\?|$)/.test(u) && !u.includes('/lib/')))];
    try { const old = (await Promise.all(L.map(async u => { const [a, b] = await Promise.all([seen[u] ?? fetch(u, { cache: 'force-cache' }).then(stamp), fetch(u, { method: 'HEAD', cache: 'no-store' }).then(stamp)]); seen[u] = a; return a && b && a !== b ? u : 0; }))).filter(Boolean); if (old.length) { await Promise.all(old.map(u => fetch(u, { cache: 'reload' }))); ready = true; } } catch { /* нет сети: проверим позже */ }
  }, seen = {};
  look(); setInterval(look, LOCAL ? 20000 : 300000); document.addEventListener('visibilitychange', look);
}
