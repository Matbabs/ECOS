// Logique pure du site ECOS : aucun accès au DOM ni au stockage. Testée sous Node (tests/logic.test.js).
(function (root) {
  const RANG = { jamais: 0, difficile: 1, moyen: 2, facile: 3 };

  function emptyState() {
    return { version: 1, sdd: {}, agenda: { objectif: 5, examen: null, jours: {} }, gestes: {}, fiches: [] };
  }

  function entry(state, n) {
    return (state.sdd[n] = state.sdd[n] || { passages: [], difficulte: null });
  }

  function statut(e) {
    if (!e || !e.passages.length) return 'jamais';
    return e.difficulte || 'moyen';
  }

  function addPassage(state, n, dateISO) { entry(state, n).passages.push(dateISO); return state; }
  function undoPassage(state, n) { entry(state, n).passages.pop(); return state; }
  function setDifficulte(state, n, d) { entry(state, n).difficulte = d; return state; }

  function addDays(iso, k) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10);
  }

  function stats(data, state) {
    const blank = () => ({ faites: 0, total: 0, facile: 0, moyen: 0, difficile: 0 });
    const parMatiere = {}, parFamille = {};
    let jamais = 0;
    for (const s of data.sdd) {
      const st = statut(state.sdd[s.n]);
      if (st === 'jamais') jamais++;
      const buckets = s.matieres.map(m => (parMatiere[m] = parMatiere[m] || blank()));
      buckets.push(parFamille[s.famille] = parFamille[s.famille] || blank());
      for (const b of buckets) {
        b.total++;
        if (st !== 'jamais') { b.faites++; b[st]++; }
      }
    }
    return { parMatiere, parFamille, jamais };
  }

  // File de priorité : jamais → difficile → moyen → facile (dernier passage le plus ancien d'abord), puis n.
  function queue(data, state) {
    const last = n => { const p = (state.sdd[n] || { passages: [] }).passages; return p.length ? p[p.length - 1] : ''; };
    return data.sdd.map(s => s.n).sort((a, b) => {
      const ra = RANG[statut(state.sdd[a])], rb = RANG[statut(state.sdd[b])];
      if (ra !== rb) return ra - rb;
      if (ra === RANG.facile && last(a) !== last(b)) return last(a) < last(b) ? -1 : 1;
      return a - b;
    });
  }

  // Remplit l'agenda d'aujourd'hui à la fin (examen, sinon 60 jours) avec la file de priorité.
  // topUp=false : seuls les jours vides sont remplis. topUp=true : chaque jour est complété jusqu'à l'objectif.
  function fill(data, state, todayISO, topUp) {
    const { objectif, examen, jours } = state.agenda;
    const cap = addDays(todayISO, 364); // une date d'examen mal tapée (2207) ne doit pas saturer le stockage
    const end = examen ? (examen < cap ? examen : cap) : addDays(todayISO, 59);
    if (!(objectif > 0) || !data.sdd.length || end < todayISO) return state;
    // Les SDD déjà planifiées à venir passent en fin de premier tour.
    const planned = new Set();
    for (const d in jours) if (d >= todayISO) jours[d].forEach(x => { if (!x.fait) planned.add(x.n); });
    const q = queue(data, state);
    const order = [...q.filter(n => !planned.has(n)), ...q.filter(n => planned.has(n))];
    const perDay = Math.min(objectif, order.length);
    let i = 0;
    for (let d = todayISO; d <= end; d = addDays(d, 1)) {
      const day = jours[d] || [];
      if (day.length && !topUp) continue;
      const taken = new Set(day.map(x => x.n));
      for (let tries = 0; day.length < perDay && tries < order.length; tries++) {
        const n = order[i++ % order.length];
        if (!taken.has(n)) { day.push({ n, fait: false }); taken.add(n); }
      }
      if (day.length) jours[d] = day;
    }
    return state;
  }
  const autoPlan = (data, state, todayISO) => fill(data, state, todayISO, false);

  // Vide l'agenda à partir d'aujourd'hui : le passé et les SDD cochées (liées aux passages) restent.
  function clearAgenda(state, todayISO) {
    const { jours } = state.agenda;
    for (const d of Object.keys(jours)) {
      if (d < todayISO) continue;
      jours[d] = jours[d].filter(x => x.fait);
      if (!jours[d].length) delete jours[d];
    }
    return state;
  }
  // Vide puis recharge selon la priorité actuelle (jamais → difficile → moyen → facile).
  const replan = (data, state, todayISO) => fill(data, clearAgenda(state, todayISO), todayISO, true);

  function checkPlanned(state, dateISO, n, fait) {
    const item = (state.agenda.jours[dateISO] || []).find(x => x.n === n);
    if (item) item.fait = fait;
    const e = entry(state, n);
    if (fait) e.passages.push(dateISO);
    else {
      const i = e.passages.lastIndexOf(dateISO);
      if (i >= 0) e.passages.splice(i, 1);
    }
    return state;
  }

  function exportState(state, files) {
    return JSON.stringify({ app: 'ecos', version: 1, exportedAt: new Date().toISOString(), state, files: files || [] });
  }

  function importState(text) {
    let o;
    try { o = JSON.parse(text); } catch { throw new Error('Sauvegarde invalide'); }
    const s = o && o.state;
    const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
    const files = o && o.files === undefined ? [] : o && o.files;
    const okFile = f => obj(f) && typeof f.id === 'string' && typeof f.nom === 'string' &&
      typeof f.base64 === 'string' && /^[A-Za-z0-9+/]*={0,2}$/.test(f.base64);
    const ok = obj(o) && o.app === 'ecos' && o.version === 1 && obj(s) && obj(s.sdd) && obj(s.agenda) &&
      obj(s.agenda.jours) && obj(s.gestes) && Array.isArray(s.fiches) && Array.isArray(files) && files.every(okFile);
    if (!ok) throw new Error('Sauvegarde invalide');
    return { state: s, files };
  }

  const api = { emptyState, statut, addPassage, undoPassage, setDifficulte, addDays, stats, autoPlan,
    clearAgenda, replan, checkPlanned, exportState, importState };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ECOS_LOGIC = api;
})(this);
