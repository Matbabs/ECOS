// À coller dans la console (F12) sur une page sites.google.com/view/tutoratcrepe/... déjà connecté.
// Lecture seule : parcourt les sous-pages /ecos/, récupère titres, liens et dossiers Drive intégrés,
// puis télécharge crepe-export.json.
(async () => {
  const ROOT = '/view/tutoratcrepe/ecos/';
  const clean = (h) => {
    try {
      const u = new URL(h, location.origin);
      if (u.hostname === 'www.google.com' && u.pathname === '/url') return u.searchParams.get('q');
      return u.origin + u.pathname + (u.hostname.includes('google.com') ? u.search : '');
    } catch { return null; }
  };
  // Le compte Google utilisé (authuser) doit suivre chaque requête, sinon redirection vers la connexion.
  const au = new URLSearchParams(location.search).get('authuser');
  const withAu = (u) => (au ? `${u}?authuser=${au}` : u);
  const todo = [location.origin + location.pathname], seen = new Set(), pages = [], errors = [];
  while (todo.length && seen.size < 300) {
    const url = todo.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    let html;
    try {
      const r = await fetch(withAu(url), { credentials: 'include' });
      html = await r.text();
    } catch (e) { errors.push(url); console.warn('[crepe] échec', url, e); continue; }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const main = doc.querySelector('[role=main]') || doc.body;
    const links = [], frames = [];
    let heading = '';
    for (const el of main.querySelectorAll('h1,h2,h3,h4,a[href],iframe[src],[data-url]')) {
      if (/^H\d$/.test(el.tagName)) { heading = el.textContent.trim(); continue; }
      if (el.tagName === 'IFRAME' || el.dataset.url) { frames.push({ heading, src: el.src || el.dataset.url }); continue; }
      const href = clean(el.getAttribute('href'));
      if (href) links.push({ heading, text: el.textContent.trim(), href });
    }
    for (const a of doc.querySelectorAll('a[href]')) {
      const p = new URL(a.getAttribute('href'), location.origin);
      if (p.origin === location.origin && p.pathname.startsWith(ROOT)) todo.push(p.origin + p.pathname);
    }
    // Les contenus intégrés (dossiers/docs Drive) ne sont pas des <a> : on relève toute URL Drive/Docs du code brut.
    const raw = html.replace(/\\u003d/g, '=').replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    const drive = [...new Set(raw.match(/https:\/\/(?:drive|docs)\.google\.com\/[^"'\s\\<>]+/g) || [])];
    pages.push({ url, title: doc.title, links, frames, drive, text: main.innerText?.slice(0, 20000) || main.textContent.slice(0, 20000) });
    console.log(`[crepe] ${pages.length} ${url} — ${links.length} liens, ${frames.length} intégrés, ${drive.length} Drive`);
  }
  const blob = new Blob([JSON.stringify({ pages, errors }, null, 1)], { type: 'application/json' });
  Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'crepe-export.json' }).click();
  console.log(`[crepe] terminé : ${pages.length} pages, ${errors.length} échecs`);
})();
