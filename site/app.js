// Interface du site ECOS : rendu par onglet (routeur sur le hash) et actions délégués via data-action.
(function () {
  const D = window.ECOS_DATA, L = window.ECOS_LOGIC, S = window.ECOS_STORE;
  const app = document.getElementById('app');
  const BY_N = new Map(D.sdd.map(s => [s.n, s]));
  const STATUTS = { jamais: 'Jamais fait', facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };
  const SOURCES = [['crepe', 'CREPE'], ['medecins', 'National — validé médecins'], ['etudiants', 'National — validé étudiants']];
  let state = S.load();
  const ui = { matiere: '', famille: '', statut: '', q: '', agendaStart: today(), ficheMatiere: '', edit: null };

  // --- utilitaires -----------------------------------------------------------
  function today() { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fmt = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const link = l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><svg class="i" aria-hidden="true"><use href="#i-external"/></svg>${esc(l.label)}</a></li>`;
  const options = (list, sel, empty) => `<option value="">${empty}</option>` +
    list.map(v => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');
  // En cas d'échec (stockage plein), on prévient et on revient au dernier état enregistré.
  function save() {
    try { S.save(state); return true; } catch (e) {
      console.error('[ecos] enregistrement impossible', e);
      alert('Impossible d’enregistrer : le stockage du navigateur est plein. Fais « Sauvegarder », puis supprime des fichiers joints volumineux.');
      state = S.load();
      return false;
    }
  }
  const validDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '2000-01-01' && v <= '2100-12-31';
  // Abandon d'un brouillon de fiche : les fichiers ajoutés pendant l'édition ne doivent pas rester orphelins.
  function discardDraft() {
    if (ui.edit) [...ui.edit.fichiers, ...ui.edit.removed].filter(x => x.nouveau).forEach(x => S.deleteFile(x.id));
    ui.edit = null;
  }

  // Mise en forme légère des fiches : # titre, - puce, **gras** (après échappement).
  function miniMd(text) {
    const out = []; let list = false;
    for (const line of esc(text).split('\n')) {
      const b = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      if (/^- /.test(line)) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${b.slice(2)}</li>`); continue; }
      if (list) { out.push('</ul>'); list = false; }
      if (/^#+ /.test(line)) out.push(`<h4>${b.replace(/^#+ /, '')}</h4>`);
      else if (line.trim()) out.push(`<p>${b}</p>`);
    }
    if (list) out.push('</ul>');
    return out.join('');
  }

  // --- éléments communs --------------------------------------------------------
  const icon = name => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const badge = st => `<span class="badge"><span class="dot ${st}"></span>${st === 'jamais' ? 'jamais faite' : STATUTS[st].toLowerCase()}</span>`;
  const head = (title, sub, aside = '') => `<header class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${aside}</header>`;
  const fmtLong = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const passagesOf = n => (state.sdd[n] || { passages: [] }).passages;
  const plural = (k, w) => `${k} ${w}${k > 1 ? 's' : ''}`;
  const days14 = t => Array.from({ length: 14 }, (_, i) => L.addDays(t, i - 13));
  const srcLine = s => {
    const nat = s.sources.medecins.length + s.sources.etudiants.length;
    return [s.sources.crepe.length && `CREPE ${s.sources.crepe.length}`, nat && `National ${nat}`].filter(Boolean).join(' · ') || 'aucun entraînement';
  };
  function statusStrip() {
    const st = L.stats(D, state), total = D.sdd.length;
    const passages = D.sdd.reduce((a, s) => a + passagesOf(s.n).length, 0);
    const rouges = D.sdd.filter(s => L.statut(state.sdd[s.n]) === 'difficile').length;
    const vus = D.gestes.filter(g => state.gestes[g.id]).length;
    return `<div class="status">
      <div>${icon('check-circle')}<b>${total - st.jamais}</b><span>/ ${total} SDD faites</span></div>
      <div>${icon('pulse')}<b>${passages}</b><span>${passages > 1 ? 'passages' : 'passage'} au total</span></div>
      <div>${icon('flag')}<b>${rouges}</b><span>en rouge à revoir</span></div>
      <div>${icon('video')}<b>${vus}</b><span>/ ${D.gestes.length} gestes vus</span></div></div>`;
  }
  // SDD rouges, la plus anciennement travaillée d'abord : ce qu'il faut reprendre.
  function aReprendre(k) {
    const last = n => passagesOf(n).at(-1) || '';
    const list = D.sdd.filter(s => L.statut(state.sdd[s.n]) === 'difficile').sort((a, b) => last(a.n).localeCompare(last(b.n))).slice(0, k);
    return `<section class="panel"><div class="panel-head"><h2>${icon('flag')}À reprendre</h2><span class="count">SDD en rouge</span></div>
      ${list.length ? `<ul class="mini">${list.map(s => `<li><a href="#sdd/${s.n}"><b>${s.n}</b><span>${esc(s.intitule)}</span>
        <small>${passagesOf(s.n).length ? 'dernier passage ' + fmt(last(s.n)) : ''}</small></a></li>`).join('')}</ul>`
        : '<p class="empty">Aucune SDD en rouge. Les SDD notées « difficile » apparaîtront ici.</p>'}</section>`;
  }
  // Une ligne de pancarte : 14 colonnes-jours, un point par passage, les points reliés à l'encre.
  function trackCells(n, days, t, planned) {
    const counts = {}; passagesOf(n).forEach(d => { counts[d] = (counts[d] || 0) + 1; });
    const idx = days.map((d, i) => counts[d] ? i : -1).filter(i => i >= 0);
    const cells = days.map(d => `<i class="${d === t ? 'col-today' : ''}">${counts[d] ? `<span class="pt"${counts[d] > 1 ? ` data-k="${counts[d]}"` : ''} title="${fmt(d)}"></span>`
      : d === t && planned ? '<span class="plan-mark" title="Prévue aujourd’hui"></span>' : ''}</i>`).join('');
    const line = idx.length > 1 ? `<svg class="ink" viewBox="0 0 14 1" preserveAspectRatio="none" aria-hidden="true"><polyline points="${idx.map(i => `${i + .5},.5`).join(' ')}"/></svg>` : '';
    return `<div class="track">${cells}${line}</div>`;
  }
  const dayHead = (days, t) => `<div class="track">${days.map(d => {
    const dt = new Date(d + 'T12:00:00');
    return `<i class="${d === t ? 'col-today' : ''}"><small>${dt.toLocaleDateString('fr-FR', { weekday: 'narrow' })}</small>${dt.getDate()}</i>`;
  }).join('')}</div>`;

  // --- Aujourd'hui : plan du jour + pancarte -------------------------------------
  function viewToday() {
    const t = today(), a = state.agenda, items = a.jours[t] || [];
    const faits = items.filter(x => x.fait).length;
    const next = items.find(x => !x.fait);
    const reste = a.examen && a.examen >= t ? Math.round((new Date(a.examen) - new Date(t)) / 864e5) : null;
    const sub = [items.length ? `${plural(items.length, 'SDD prévue')} aujourd'hui` : 'Rien de prévu aujourd’hui',
      reste !== null && `examen dans ${plural(reste, 'jour')}`].filter(Boolean).join(' · ');
    const plan = items.length ? `<ul>${items.map(x => {
      const s = BY_N.get(x.n), cls = x.fait ? 'done' : x === next ? 'next' : '';
      return `<li class="${cls}"><input type="checkbox" ${x.fait ? 'checked' : ''} data-action="check" data-d="${t}" data-n="${x.n}" aria-label="SDD ${x.n} faite">
        <a class="n" href="#sdd/${x.n}">${x.n}</a>
        <div><a class="t" href="#sdd/${x.n}">${s ? esc(s.intitule) : 'SDD inconnue'}</a><span class="m">${s ? esc(s.matieres.join(' · ')) + ' · ' + srcLine(s) : ''}</span></div>
        ${badge(L.statut(state.sdd[x.n]))}
        ${x === next ? `<div class="go row"><a class="button primary-link" href="#sdd/${x.n}">${icon('play')}Ouvrir la SDD ${x.n}</a></div>` : ''}</li>`;
    }).join('')}</ul>`
      : `<div class="empty"><p>Aucune SDD planifiée pour aujourd’hui.</p><div class="row">
          <button type="button" class="primary" data-action="autoplan">${icon('wand')}Remplir l’agenda</button>
          <a class="button" href="#agenda">${icon('calendar')}Ouvrir l’agenda</a></div></div>`;
    return `${head(fmtLong(t), sub)}
      ${statusStrip()}
      <div class="today">
        <div class="stack">
          <section class="panel">
            <div class="panel-head"><h2>${icon('checks')}Plan du jour</h2><span class="count">${faits} / ${items.length} faites</span></div>
            ${items.length && faits === items.length ? `<p class="bouclee">${icon('check-circle')}<span><b>Plan du jour bouclé.</b> ${faits} SDD sur ${items.length}, chacune comptée comme passage.</span></p>` : ''}
            <div class="plan">${plan}</div>
          </section>
          ${aReprendre(6)}
        </div>
        <section class="panel">${pancarte(t)}</section>
      </div>`;
  }

  // La pancarte : 14 jours en colonnes, une ligne par SDD travaillée ou prévue aujourd'hui.
  function pancarte(t) {
    const days = days14(t), first = days[0];
    const planned = new Set((state.agenda.jours[t] || []).map(x => x.n));
    const rows = D.sdd.map(s => ({ s, p: passagesOf(s.n).filter(d => d >= first && d <= t) }))
      .filter(r => r.p.length || planned.has(r.s.n))
      .sort((a, b) => (b.p[b.p.length - 1] || '').localeCompare(a.p[a.p.length - 1] || '') || a.s.n - b.s.n)
      .slice(0, 24);
    const body = rows.map(({ s }) => `<div class="pc-row"><a class="lab" href="#sdd/${s.n}"><b>${s.n}</b><span>${esc(s.intitule)}</span></a>
        ${trackCells(s.n, days, t, planned.has(s.n))}<div class="end">${badge(L.statut(state.sdd[s.n]))}</div></div>`).join('');
    return `<div class="panel-head"><h2>${icon('pulse')}Pancarte · 14 derniers jours</h2><span class="count">${rows.length} SDD</span></div>
      <div class="pancarte"><div class="pc">
        <div class="pc-row pc-head"><div class="lab">SDD</div>${dayHead(days, t)}<div class="end">Statut</div></div>
        ${body || '<p class="empty">Tes passages des 14 derniers jours s’afficheront ici, un point par passage.</p>'}
      </div></div>
      <div class="legend"><span><i class="pt-s"></i>passage</span><span><i class="plan-mark"></i>prévue aujourd’hui</span>
        ${['facile', 'moyen', 'difficile', 'jamais'].map(badge).join('')}</div>`;
  }

  // --- SDD : liste à gauche, SDD ouverte à droite ----------------------------------
  function viewSdd(arg) {
    const sel = arg ? Number(arg) : null;
    const q = norm(ui.q.trim());
    const rows = D.sdd.filter(s =>
      (!ui.matiere || s.matieres.includes(ui.matiere)) &&
      (!ui.famille || s.famille === ui.famille) &&
      (!ui.statut || L.statut(state.sdd[s.n]) === ui.statut) &&
      (!q || String(s.n) === q || norm(s.intitule).includes(q)));
    const autres = ui.matiere && D.autresCrepe[ui.matiere];
    return `<div class="split${sel ? ' has-detail' : ''}">
      <section class="pane list-pane">
        <div class="pane-head">
          <div class="row between"><h1>Les 356 SDD</h1><span class="count">${rows.length} affichée${rows.length > 1 ? 's' : ''}</span></div>
          <label class="search">${icon('search')}<input type="search" data-ui="q" placeholder="Filtrer : numéro ou intitulé" aria-label="Filtrer les SDD" value="${esc(ui.q)}"></label>
          <div class="selects">
            <select data-ui="matiere" aria-label="Matière">${options(D.matieres, ui.matiere, 'Matière : toutes')}</select>
            <select data-ui="famille" aria-label="Famille">${options(D.familles, ui.famille, 'Famille : toutes')}</select>
            <select data-ui="statut" aria-label="Statut">${`<option value="">Statut : tous</option>` +
              Object.entries(STATUTS).map(([k, v]) => `<option value="${k}"${k === ui.statut ? ' selected' : ''}>${v}</option>`).join('')}</select>
          </div>
        </div>
        <div class="pane-scroll" data-keep="sdd-list">
          ${rows.length ? `<ul class="sdd-list">${rows.map(s => {
            const nb = passagesOf(s.n).length;
            return `<li><a href="#sdd/${s.n}"${s.n === sel ? ' class="on" aria-current="true"' : ''}><span class="n">${s.n}</span>
              <span class="t">${esc(s.intitule)}<small>${esc(s.matieres.join(' · '))}</small></span>
              ${badge(L.statut(state.sdd[s.n]))}<span class="nb">${nb ? '×' + nb : ''}</span></a></li>`;
          }).join('')}</ul>` : '<p class="empty">Aucune SDD ne correspond à ces filtres.</p>'}
          ${autres ? `<div class="autres"><h3>${icon('book')}Autres stations CREPE · ${esc(ui.matiere)}</h3><p class="hint">Stations de la page matière du tutorat, non rattachées à une SDD précise.</p>
            <ul class="links">${autres.map(link).join('')}</ul></div>` : ''}
        </div>
        <p class="keys"><kbd>↑</kbd><kbd>↓</kbd> changer de SDD · <kbd>+</kbd> compter un passage · <kbd>/</kbd> aller à une SDD</p>
      </section>
      <section class="pane detail-pane" data-keep="sdd-detail">${sel ? sddDetail(sel) : sddEmpty()}</section>
    </div>`;
  }
  function sddEmpty() {
    const next = (state.agenda.jours[today()] || []).find(x => !x.fait);
    return `<div class="empty big">${icon('rosette')}<p>Choisis une SDD dans la liste pour voir ses entraînements et compter tes passages.</p>
      ${next ? `<a class="button primary-link" href="#sdd/${next.n}">${icon('play')}Ouvrir la prochaine du plan : SDD ${next.n}</a>` : ''}</div>`;
  }
  function sddDetail(n) {
    const s = BY_N.get(n);
    if (!s) return `<div class="empty big"><p>Aucune SDD ne porte le numéro ${esc(n)}.</p></div>`;
    const e = state.sdd[n] || { passages: [], difficulte: null };
    const groups = SOURCES.filter(([k]) => s.sources[k].length);
    const fiches = state.fiches.filter(f => f.sdd.includes(n));
    const t = today(), days = days14(t);
    const older = e.passages.filter(d => d < days[0]).length;
    return `<a class="back narrow-only" href="#sdd">${icon('back')}Toutes les SDD</a>
      <header class="sdd-title"><span class="n">${n}</span><div><h2>${esc(s.intitule)}</h2>
        <p>${esc(s.famille)} · ${esc(s.matieres.join(' · '))}</p></div></header>
      <section class="suivi">
        <div class="counter"><span class="big">${e.passages.length}</span><span class="muted">${e.passages.length > 1 ? 'passages' : 'passage'}</span>
          <button type="button" class="primary" data-action="passage" data-n="${n}">${icon('plus')}1 passage<kbd>+</kbd></button>
          <button type="button" class="icon" data-action="undo" data-n="${n}" title="Annuler le dernier passage" aria-label="Annuler le dernier passage" ${e.passages.length ? '' : 'disabled'}>${icon('undo')}</button></div>
        <div class="seg" role="group" aria-label="Difficulté ressentie">${['facile', 'moyen', 'difficile'].map(d => `<button type="button" class="${d}${e.difficulte === d ? ' on' : ''}" aria-pressed="${e.difficulte === d}" data-action="diff" data-n="${n}" data-d="${d}"><span class="dot ${d}"></span>${STATUTS[d]}</button>`).join('')}</div>
        <div class="curve pc"><div class="pc-row pc-head">${dayHead(days, t)}</div><div class="pc-row">${trackCells(n, days, t, false)}</div>
          <p class="hint">${e.passages.length ? `Dernier passage ${fmt(e.passages.at(-1))}${older ? ` · ${older} avant ces 14 jours` : ''}` : 'Aucun passage pour l’instant.'}</p></div>
      </section>
      <section><h3>${icon('book')}Entraînements <span class="count">${srcLine(s)}</span></h3>
        ${groups.length ? `<div class="src-cols">${groups.map(([k, label]) => `<div><h4>${label}</h4><ul class="links">${s.sources[k].map(link).join('')}</ul></div>`).join('')}</div>`
          : '<p class="muted">Aucun entraînement disponible pour cette SDD dans les sources. Tu peux lui rattacher une fiche perso.</p>'}
      </section>
      <section><h3>${icon('file')}Mes fiches</h3>
        ${fiches.length ? `<ul class="links">${fiches.map(f => `<li><a href="#fiches/${esc(f.id)}">${icon('file')}${esc(f.titre)}</a></li>`).join('')}</ul>`
          : `<p class="muted">Aucune fiche rattachée. Dans « Mes fiches », indique ${n} dans « SDD rattachées ».</p>`}
      </section>`;
  }

  // --- Agenda : réglages à gauche, 14 jours sur toute la hauteur ---------------------
  function viewAgenda() {
    const a = state.agenda, t = today();
    const days = Array.from({ length: 14 }, (_, i) => L.addDays(ui.agendaStart, i));
    const reste = a.examen && a.examen >= t ? Math.round((new Date(a.examen) - new Date(t)) / 864e5) : null;
    return `<div class="agenda">
      <aside class="pane agenda-side">
        <h1>Agenda</h1>
        <div class="row nav-days">
          <button type="button" class="icon" data-action="shift" data-k="-14" aria-label="14 jours avant">${icon('back')}</button>
          <button type="button" data-action="shift" data-k="0">Aujourd’hui</button>
          <button type="button" class="icon" data-action="shift" data-k="14" aria-label="14 jours après">${icon('next')}</button>
        </div>
        <p class="count">${fmt(days[0])} – ${fmt(days[13])}</p>
        <label>SDD par jour<input type="number" min="0" max="50" value="${a.objectif}" data-action="objectif"></label>
        <label>Date de l’examen<input type="date" value="${a.examen || ''}" data-action="examen"></label>
        ${reste !== null ? `<p class="countdown"><b>${reste}</b> jour${reste > 1 ? 's' : ''} avant l’examen</p>` : ''}
        <div class="plan-actions">
          <button type="button" class="primary" data-action="replan">${icon('wand')}Recharger selon ma progression</button>
          <button type="button" data-action="autoplan">${icon('plus')}Remplir les jours vides</button>
          <button type="button" class="danger" data-action="clear-agenda">${icon('trash')}Vider l’agenda</button>
        </div>
        <p class="hint">« Recharger » vide l’agenda à partir d’aujourd’hui puis le remplit à nouveau : SDD jamais faites d’abord, puis rouges, orange, et les vertes vues il y a le plus longtemps. Le passé et les SDD déjà cochées sont gardés.</p>
        <p class="hint">Survole une SDD pour la déplacer ${icon('calendar')} ou la retirer ${icon('x')}.</p>
      </aside>
      <div class="days">${days.map(d => {
        const items = a.jours[d] || [];
        return `<section class="day${d === t ? ' today' : ''}${d < t ? ' past' : ''}">
          <header><b>${new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</b><span class="count">${items.filter(x => x.fait).length}/${items.length}</span></header>
          <ul>${items.map((x, i) => {
            const s = BY_N.get(x.n);
            return `<li class="${x.fait ? 'done' : ''}"><input type="checkbox" ${x.fait ? 'checked' : ''} data-action="check" data-d="${d}" data-n="${x.n}" aria-label="SDD ${x.n} faite">
              <a href="#sdd/${x.n}" title="${s ? esc(s.intitule) : ''}"><b>${x.n}</b>${s ? esc(s.intitule) : ''}</a>
              <span class="tools"><input type="date" title="Déplacer au…" aria-label="Déplacer la SDD ${x.n}" data-action="move" data-d="${d}" data-i="${i}">
              <button type="button" class="icon" title="Retirer" aria-label="Retirer la SDD ${x.n}" data-action="remove" data-d="${d}" data-i="${i}">${icon('x')}</button></span></li>`;
          }).join('')}</ul>
          <form data-action="add" data-d="${d}"><input type="number" min="1" placeholder="+ n° SDD" aria-label="Ajouter une SDD le ${fmt(d)}"></form>
        </section>`;
      }).join('')}</div>
    </div>`;
  }

  // --- Progression -------------------------------------------------------------
  function bar(b) {
    const pct = k => (100 * b[k] / b.total).toFixed(1) + '%';
    return `<div class="bar" title="${b.facile} facile · ${b.moyen} moyen · ${b.difficile} difficile · ${b.total - b.faites} jamais faites">
      <span class="facile" style="width:${pct('facile')}"></span><span class="moyen" style="width:${pct('moyen')}"></span><span class="difficile" style="width:${pct('difficile')}"></span></div>`;
  }
  function progRows(groups, order, link) {
    return order.filter(k => groups[k]).map(k => `<${link ? `a href="#sdd" data-matiere="${esc(k)}"` : 'div'} class="prog-row"><span class="k">${esc(k)}</span>
      <span class="c">${groups[k].faites}/${groups[k].total}</span>${bar(groups[k])}</${link ? 'a' : 'div'}>`).join('');
  }
  function viewProgression() {
    const st = L.stats(D, state);
    return `${head('Progression', 'Vert facile, orange moyen, rouge difficile, gris jamais faite. Clique une matière pour voir ses SDD.',
        `<div class="legend bare">${['facile', 'moyen', 'difficile', 'jamais'].map(badge).join('')}</div>`)}
      ${statusStrip()}
      <div class="prog-layout">
        <div class="stack">
          <section class="panel"><div class="panel-head"><h2>${icon('layers')}Par famille</h2></div><div class="prog">${progRows(st.parFamille, D.familles)}</div></section>
          ${aReprendre(8)}
        </div>
        <section class="panel"><div class="panel-head"><h2>${icon('grid')}Par matière</h2><span class="count">${D.matieres.length} matières</span></div>
          <div class="prog cols">${progRows(st.parMatiere, D.matieres, true)}</div></section>
      </div>`;
  }

  // --- Fiches : liste à gauche, fiche ou éditeur à droite -----------------------------
  function viewFiches(id) {
    const sel = state.fiches.find(f => f.id === id);
    const shown = state.fiches.filter(f => !ui.ficheMatiere || f.matiere === ui.ficheMatiere);
    const groups = D.matieres.filter(m => shown.some(f => f.matiere === m));
    return `<div class="split${sel || ui.edit ? ' has-detail' : ''}">
      <section class="pane list-pane">
        <div class="pane-head">
          <div class="row between"><h1>Mes fiches</h1><button type="button" class="primary" data-action="new-fiche">${icon('plus')}Nouvelle fiche</button></div>
          <select data-ui="ficheMatiere" aria-label="Matière">${options(D.matieres, ui.ficheMatiere, 'Toutes les matières')}</select>
        </div>
        <div class="pane-scroll" data-keep="fiches-list">
          ${groups.length ? groups.map(m => `<h3 class="group">${esc(m)}</h3><ul class="fiche-list">${shown.filter(f => f.matiere === m).map(f =>
            `<li><a href="#fiches/${esc(f.id)}"${f === sel ? ' class="on" aria-current="true"' : ''}>${icon('file')}<span>${esc(f.titre)}</span>
              ${f.sdd.length ? `<small>SDD ${f.sdd.map(Number).join(', ')}</small>` : ''}</a></li>`).join('')}</ul>`).join('')
            : `<p class="empty">${state.fiches.length ? 'Aucune fiche dans cette matière.' : 'Aucune fiche pour l’instant.'}</p>`}
        </div>
      </section>
      <section class="pane detail-pane" data-keep="fiches-detail">${ui.edit ? ficheForm(ui.edit) : sel ? ficheView(sel) : `<div class="empty big">${icon('rosette')}
        <p>${state.fiches.length ? 'Choisis une fiche à gauche, ou écris-en une nouvelle.' : 'Écris ta première fiche : un titre, une matière, ton texte, et les SDD qu’elle couvre.'}</p>
        <button type="button" class="primary" data-action="new-fiche">${icon('plus')}Nouvelle fiche</button></div>`}</section>
    </div>`;
  }
  function ficheView(f) {
    return `<a class="back narrow-only" href="#fiches">${icon('back')}Toutes les fiches</a>
      <header class="fiche-head"><div><h2>${esc(f.titre)}</h2><p class="muted">${esc(f.matiere)}</p></div>
        <div class="row"><button type="button" data-action="edit-fiche" data-id="${esc(f.id)}">${icon('edit')}Modifier</button>
        <button type="button" class="danger" data-action="del-fiche" data-id="${esc(f.id)}">${icon('trash')}Supprimer</button></div></header>
      ${f.sdd.length ? `<div class="row chips">${f.sdd.map(n => `<a class="chip" href="#sdd/${Number(n)}">SDD ${Number(n)}${BY_N.get(Number(n)) ? ' · ' + esc(BY_N.get(Number(n)).intitule) : ''}</a>`).join('')}</div>` : ''}
      <div class="md">${miniMd(f.texte) || '<p class="muted">Pas de texte.</p>'}</div>
      ${f.liens.length || f.fichiers.length ? `<h3>${icon('link')}Liens et fichiers</h3><ul class="links">${f.liens.map(link).join('')}
        ${f.fichiers.map(x => `<li><a href="#" data-action="open-file" data-id="${esc(x.id)}">${icon('clip')}${esc(x.nom)}</a></li>`).join('')}</ul>` : ''}`;
  }
  function ficheForm(f) {
    return `<form class="fiche-form" data-action="save-fiche">
      <h2>${f.id ? 'Modifier la fiche' : 'Nouvelle fiche'}</h2>
      <div class="form-row"><label>Titre <input name="titre" required value="${esc(f.titre)}"></label>
      <label>Matière <select name="matiere" required>${options(D.matieres, f.matiere, '— choisir —')}</select></label>
      <label>SDD rattachées <input name="sdd" placeholder="ex. 2, 14" value="${esc(f.sddRaw ?? f.sdd.join(', '))}"></label></div>
      <label>Texte <span class="hint">(# titre, - puce, **gras**)</span><textarea name="texte" rows="16" placeholder="# Signes de gravité&#10;- point clé&#10;**à retenir**">${esc(f.texte)}</textarea></label>
      <div class="form-row two">
      <fieldset><legend>Liens</legend>
        ${f.liens.map((l, i) => `<div class="row">${icon('link')}<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a><button type="button" class="icon" aria-label="Retirer le lien" data-action="del-lien" data-i="${i}">${icon('x')}</button></div>`).join('')}
        <div class="row"><input name="lienLabel" placeholder="Libellé"><input name="lienUrl" type="url" placeholder="https://…">
        <button type="button" data-action="add-lien">${icon('plus')}Ajouter</button></div></fieldset>
      <fieldset><legend>Fichiers joints</legend>
        ${f.fichiers.map((x, i) => `<div class="row">${icon('clip')}${esc(x.nom)}<button type="button" class="icon" aria-label="Retirer le fichier" data-action="del-fichier" data-i="${i}">${icon('x')}</button></div>`).join('')}
        <input type="file" multiple accept=".pdf,image/*" data-action="add-fichiers"></fieldset></div>
      <p class="error" id="fiche-error"></p>
      <div class="row"><button class="primary">${icon('check')}Enregistrer</button><button type="button" data-action="cancel-fiche">Annuler</button></div>
    </form>`;
  }
  // Recopie les champs du formulaire dans le brouillon avant un re-rendu.
  function syncForm() {
    const f = app.querySelector('form.fiche-form');
    if (!f || !ui.edit) return;
    for (const k of ['titre', 'matiere', 'texte']) ui.edit[k] = f.elements[k].value;
    ui.edit.sddRaw = f.elements.sdd.value;
  }

  // --- Gestes et annales -------------------------------------------------------
  function viewGestes() {
    const vus = D.gestes.filter(g => state.gestes[g.id]).length;
    return `${head('Gestes', `${vus} / ${D.gestes.length} vidéos ICAP vues`, `<div class="progress-line" aria-hidden="true"><i style="width:${(100 * vus / D.gestes.length).toFixed(1)}%"></i></div>`)}
      <ul class="checklist">${D.gestes.map(g => `<li class="${state.gestes[g.id] ? 'seen' : ''}"><label>
        <input type="checkbox" data-action="geste" data-id="${esc(g.id)}" ${state.gestes[g.id] ? 'checked' : ''}><span class="n">${g.n}</span><span class="t">${esc(g.titre)}${state.gestes[g.id] ? `<small>vu le ${fmt(state.gestes[g.id])}</small>` : ''}</span></label>
        <a class="watch" href="${esc(g.url)}" target="_blank" rel="noopener">${icon('play')}Vidéo</a></li>`).join('')}</ul>`;
  }
  function viewCcb() {
    const groups = [...new Set(D.ccb.map(c => c.concours))].sort((a, b) => (a === 'Autres') - (b === 'Autres'));
    return `${head('Annales CCB', `${D.ccb.length} stations des concours blancs de Rennes`)}
      <div class="ccb">${groups.map(g => {
        const list = D.ccb.filter(c => c.concours === g);
        return `<section class="panel"><div class="panel-head"><h2>${icon('archive')}${esc(g)}</h2><span class="count">${plural(list.length, 'station')}</span></div>
          <div class="panel-body"><ul class="links">${list.map(c => link({ url: c.url, label: c.titre })).join('')}</ul></div></section>`;
      }).join('')}</div>`;
  }

  // --- routeur ------------------------------------------------------------------
  const route = () => (location.hash.slice(1) || 'aujourdhui').split('/');
  let renderedHash = null;
  function render() {
    const [tab, arg] = route();
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + tab));
    const views = { aujourdhui: viewToday, sdd: () => viewSdd(arg), agenda: viewAgenda, progression: viewProgression,
      fiches: () => viewFiches(arg), gestes: viewGestes, ccb: viewCcb };
    const focus = document.activeElement && document.activeElement.dataset.ui;
    // Les panneaux gardent leur défilement au re-rendu (+1, filtres) ; le détail repart en haut quand on change d'élément.
    const same = location.hash === renderedHash, keep = {};
    app.querySelectorAll('[data-keep]').forEach(e => { keep[e.dataset.keep] = e.scrollTop; });
    app.className = ['sdd', 'fiches', 'agenda'].includes(tab) ? 'fill' : '';
    app.innerHTML = (views[tab] || views.aujourdhui)();
    app.querySelectorAll('[data-keep]').forEach(e => { if (e.dataset.keep in keep && (same || e.dataset.keep.endsWith('-list'))) e.scrollTop = keep[e.dataset.keep]; });
    if (!same) { const on = app.querySelector('.list-pane a.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
    if (focus) { const el = app.querySelector(`[data-ui="${focus}"]`); if (el) { el.focus(); if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); } }
    renderedHash = location.hash;
    renderBackup();
  }
  // Rappel de sauvegarde dans le rail : rien ne se perd si elle sauvegarde régulièrement.
  function renderBackup() {
    const el = document.getElementById('last-save'), last = localStorage.getItem('ecos.lastExport');
    const k = last ? Math.round((new Date(today()) - new Date(last)) / 864e5) : null;
    el.textContent = k === null ? 'Jamais sauvegardé' : k === 0 ? 'Sauvegardé aujourd’hui' : `Sauvegardé il y a ${plural(k, 'jour')}`;
    el.classList.toggle('late', k === null || k > 7);
  }
  let lastHash = location.hash;
  window.addEventListener('hashchange', () => {
    if (ui.edit && !confirm('Abandonner la fiche en cours ? Le texte non enregistré sera perdu.')) {
      history.replaceState(null, '', lastHash || '#fiches');
      return;
    }
    discardDraft();
    lastHash = location.hash;
    render(); window.scrollTo(0, 0);
  });

  // --- actions -----------------------------------------------------------------
  function parseSdd(raw) {
    const ns = String(raw || '').split(/[,;\s]+/).filter(Boolean).map(Number);
    const bad = ns.filter(n => !BY_N.has(n));
    if (bad.length) throw new Error('SDD inconnue(s) : ' + bad.join(', '));
    return [...new Set(ns)];
  }
  const blobToB64 = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(b); });
  const b64ToBlob = (s, type) => new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))], { type });

  async function doExport() {
    const files = await Promise.all((await S.allFiles()).map(async f => ({ id: f.id, nom: f.nom, type: f.type, base64: await blobToB64(f.blob) })));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([L.exportState(state, files)], { type: 'application/json' }));
    a.download = `ecos-sauvegarde-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    localStorage.setItem('ecos.lastExport', today()); renderBackup();
  }
  async function doImport(file) {
    let parsed;
    try { parsed = L.importState(await file.text()); } catch (e) { alert(e.message + ' : ce fichier n’est pas une sauvegarde de ce site. Rien n’a été modifié.'); return; }
    if (!confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) return;
    try {
      const files = parsed.files.map(f => ({ id: f.id, nom: f.nom, type: f.type, blob: b64ToBlob(f.base64, f.type) }));
      state = parsed.state;
      if (!save()) return render(); // état précédent conservé, fichiers non touchés
      await S.replaceFiles(files);
    } catch (e) {
      console.error('[ecos] restauration', e);
      alert('La restauration a échoué : ' + e.message);
      return render();
    }
    render();
    alert('Sauvegarde restaurée.');
  }

  document.addEventListener('click', async ev => {
    const mat = ev.target.closest('a[data-matiere]');
    if (mat) { ui.matiere = mat.dataset.matiere; ui.famille = ui.statut = ui.q = ''; }
    const el = ev.target.closest('[data-action]');
    if (!el || el.tagName === 'INPUT' || el.tagName === 'FORM') return;
    const { action } = el.dataset, n = Number(el.dataset.n), a = state.agenda;
    switch (action) {
      case 'export': return doExport();
      case 'passage': L.addPassage(state, n, today()); break;
      case 'undo': L.undoPassage(state, n); break;
      case 'diff': L.setDifficulte(state, n, el.dataset.d); break;
      case 'autoplan': L.autoPlan(D, state, today()); break;
      case 'replan':
        if (!confirm('Recharger l’agenda ? Les SDD prévues à partir d’aujourd’hui et non cochées seront remplacées selon ta progression actuelle.')) return;
        L.replan(D, state, today()); break;
      case 'clear-agenda':
        if (!confirm('Vider l’agenda à partir d’aujourd’hui ? Les jours passés et les SDD déjà cochées sont gardés.')) return;
        L.clearAgenda(state, today()); break;
      case 'shift': ui.agendaStart = Number(el.dataset.k) ? L.addDays(ui.agendaStart, Number(el.dataset.k)) : today(); break;
      case 'remove': a.jours[el.dataset.d].splice(Number(el.dataset.i), 1); break;
      case 'new-fiche': ui.edit = { id: null, titre: '', matiere: ui.ficheMatiere, texte: '', liens: [], fichiers: [], sdd: [], removed: [] }; break;
      case 'edit-fiche': { const f = state.fiches.find(x => x.id === el.dataset.id); ui.edit = { ...structuredClone(f), removed: [] }; break; }
      case 'cancel-fiche': discardDraft(); break;
      case 'add-lien': {
        syncForm();
        const f = app.querySelector('form.fiche-form'), url = f.elements.lienUrl.value.trim();
        if (!/^https?:\/\//.test(url)) { document.getElementById('fiche-error').textContent = 'Le lien doit commencer par http:// ou https://'; return; }
        ui.edit.liens.push({ label: f.elements.lienLabel.value.trim() || url, url }); break;
      }
      case 'del-lien': syncForm(); ui.edit.liens.splice(Number(el.dataset.i), 1); break;
      case 'del-fichier': syncForm(); ui.edit.removed.push(...ui.edit.fichiers.splice(Number(el.dataset.i), 1)); break;
      case 'del-fiche': {
        const f = state.fiches.find(x => x.id === el.dataset.id);
        if (!confirm(`Supprimer la fiche « ${f.titre} » et ses fichiers joints ?`)) return;
        await Promise.all(f.fichiers.map(x => S.deleteFile(x.id)));
        state.fiches = state.fiches.filter(x => x !== f); break;
      }
      case 'open-file': {
        ev.preventDefault();
        const blob = await S.getFile(el.dataset.id);
        if (!blob) { alert('Fichier introuvable (restaure une sauvegarde qui le contient).'); return; }
        window.open(URL.createObjectURL(blob), '_blank'); return;
      }
      default: return;
    }
    save(); render();
  });

  document.addEventListener('change', async ev => {
    const el = ev.target, { action } = el.dataset, a = state.agenda;
    if (el.dataset.ui && el.tagName === 'SELECT') { ui[el.dataset.ui] = el.value; return render(); }
    switch (action) {
      case 'import': if (el.files[0]) await doImport(el.files[0]); el.value = ''; return;
      case 'objectif': a.objectif = Math.max(0, Number(el.value) || 0); break;
      case 'examen': if (el.value && !validDate(el.value)) return; a.examen = el.value || null; break;
      case 'check': L.checkPlanned(state, el.dataset.d, Number(el.dataset.n), el.checked); break;
      case 'move': {
        if (!validDate(el.value)) return;
        const [item] = a.jours[el.dataset.d].splice(Number(el.dataset.i), 1);
        (a.jours[el.value] = a.jours[el.value] || []).push(item); break;
      }
      case 'geste': if (el.checked) state.gestes[el.dataset.id] = today(); else delete state.gestes[el.dataset.id]; break;
      case 'add-fichiers': {
        syncForm();
        for (const file of el.files) ui.edit.fichiers.push({ id: await S.putFile(file, file.name), nom: file.name, type: file.type, nouveau: true });
        return render();
      }
      default: return;
    }
    save(); render();
  });

  document.addEventListener('input', ev => {
    if (ev.target.dataset.ui === 'q') { ui.q = ev.target.value; render(); }
  });

  document.addEventListener('submit', async ev => {
    const f = ev.target; ev.preventDefault();
    if (f.dataset.action === 'jump') {
      const v = f.elements.q.value.trim(), n = Number((v.match(/^\d+/) || [])[0]);
      f.reset(); f.elements.q.blur();
      if (BY_N.has(n)) { location.hash = '#sdd/' + n; return; }
      ui.q = v; ui.matiere = ui.famille = ui.statut = '';
      if (location.hash === '#sdd') render(); else location.hash = '#sdd';
      return;
    }
    if (f.dataset.action === 'add') {
      const n = Number(f.elements[0].value);
      if (!BY_N.has(n)) { f.elements[0].setCustomValidity('SDD inconnue'); f.reportValidity(); f.elements[0].setCustomValidity(''); return; }
      (state.agenda.jours[f.dataset.d] = state.agenda.jours[f.dataset.d] || []).push({ n, fait: false });
    } else if (f.dataset.action === 'save-fiche') {
      syncForm();
      const e = ui.edit;
      try { e.sdd = parseSdd(e.sddRaw); } catch (err) { document.getElementById('fiche-error').textContent = err.message; return; }
      await Promise.all(e.removed.map(x => S.deleteFile(x.id)));
      const fiche = { id: e.id || 'fi' + Date.now().toString(36), titre: e.titre.trim(), matiere: e.matiere, texte: e.texte,
        liens: e.liens, fichiers: e.fichiers.map(({ id, nom, type }) => ({ id, nom, type })), sdd: e.sdd };
      const i = state.fiches.findIndex(x => x.id === fiche.id);
      if (i >= 0) state.fiches[i] = fiche; else state.fiches.push(fiche);
      ui.edit = null;
      save(); location.hash = '#fiches/' + fiche.id; return render();
    } else return;
    save(); render();
  });

  // Clavier : / pour aller à une SDD ; dans les SDD, ↑ ↓ pour changer et + pour compter un passage.
  document.addEventListener('keydown', ev => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName);
    if (ev.key === 'Escape' && ev.target.id === 'jump') { ev.target.value = ''; ev.target.blur(); return; }
    if (typing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === '/') { ev.preventDefault(); document.getElementById('jump').focus(); return; }
    const [tab, arg] = route();
    if (tab !== 'sdd') return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      const links = [...app.querySelectorAll('.sdd-list a')];
      if (!links.length) return;
      ev.preventDefault();
      const i = links.findIndex(a => a.classList.contains('on'));
      const j = i < 0 ? 0 : Math.max(0, Math.min(links.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)));
      location.hash = links[j].getAttribute('href');
    } else if ((ev.key === '+' || ev.key === '=') && BY_N.has(Number(arg))) {
      L.addPassage(state, Number(arg), today()); save(); render();
    }
  });

  document.getElementById('jump-list').innerHTML = D.sdd.map(s => `<option value="${s.n} — ${esc(s.intitule)}">`).join('');
  render();
})();
