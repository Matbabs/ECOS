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
  const pastille = st => `<span class="dot ${st}" title="${STATUTS[st]}"></span>`;
  const link = l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`;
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

  // --- onglet SDD --------------------------------------------------------------
  function viewSdd() {
    const q = norm(ui.q.trim());
    const rows = D.sdd.filter(s =>
      (!ui.matiere || s.matieres.includes(ui.matiere)) &&
      (!ui.famille || s.famille === ui.famille) &&
      (!ui.statut || L.statut(state.sdd[s.n]) === ui.statut) &&
      (!q || String(s.n) === q || norm(s.intitule).includes(q)));
    const autres = ui.matiere && D.autresCrepe[ui.matiere];
    return `
      <div class="filters">
        <select data-ui="matiere">${options(D.matieres, ui.matiere, 'Toutes les matières')}</select>
        <select data-ui="famille">${options(D.familles, ui.famille, 'Toutes les familles')}</select>
        <select data-ui="statut">${`<option value="">Tous les statuts</option>` +
          Object.entries(STATUTS).map(([k, v]) => `<option value="${k}"${k === ui.statut ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <input type="search" data-ui="q" placeholder="Rechercher (n° ou intitulé)" value="${esc(ui.q)}">
        <span class="count">${rows.length} SDD</span>
      </div>
      <ul class="sdd-list">${rows.map(s => {
        const e = state.sdd[s.n], nb = e ? e.passages.length : 0;
        const nat = s.sources.medecins.length + s.sources.etudiants.length;
        const tr = [s.sources.crepe.length && `CREPE ${s.sources.crepe.length}`, nat && `Nat ${nat}`].filter(Boolean).join(' · ');
        return `<li><a href="#sdd/${s.n}">${pastille(L.statut(e))}<span class="num">${s.n}</span>
          <span class="title">${esc(s.intitule)}</span><span class="mat">${esc(s.matieres.join(' · '))}</span>
          <span class="nb">${nb ? '×' + nb : '—'}</span><span class="src">${tr || '<em>aucun entraînement</em>'}</span></a></li>`;
      }).join('')}</ul>
      ${autres ? `<section class="card"><h3>Autres stations CREPE — ${esc(ui.matiere)}</h3>
        <p class="hint">Stations de la page matière du tutorat, non rattachées à une SDD précise.</p>
        <ul class="links">${autres.map(l => `<li>${link(l)}</li>`).join('')}</ul></section>` : ''}`;
  }

  function viewSddDetail(n) {
    const s = BY_N.get(n);
    if (!s) return `<p>SDD ${esc(n)} introuvable. <a href="#sdd">Retour à la liste</a></p>`;
    const e = state.sdd[n] || { passages: [], difficulte: null };
    const st = L.statut(e);
    const groups = SOURCES.filter(([k]) => s.sources[k].length);
    const fiches = state.fiches.filter(f => f.sdd.includes(n));
    return `
      <p><a href="#sdd">← Toutes les SDD</a></p>
      <h2>${pastille(st)} SDD ${n} — ${esc(s.intitule)}</h2>
      <p class="meta">${esc(s.famille)} · ${esc(s.matieres.join(' · '))}</p>
      <section class="card">
        <h3>Progression</h3>
        <div class="row">
          <button type="button" class="primary" data-action="passage" data-n="${n}">+1 passage</button>
          <button type="button" data-action="undo" data-n="${n}" ${e.passages.length ? '' : 'disabled'}>Annuler le dernier</button>
          <span class="nb-big">${e.passages.length} passage${e.passages.length > 1 ? 's' : ''}</span>
        </div>
        <div class="row diff">Difficulté :
          ${['facile', 'moyen', 'difficile'].map(d => `<button type="button" class="d ${d}${e.difficulte === d ? ' on' : ''}" data-action="diff" data-n="${n}" data-d="${d}">${STATUTS[d]}</button>`).join('')}
        </div>
        ${e.passages.length ? `<p class="hint">Passages : ${e.passages.map(fmt).join(', ')}</p>` : ''}
      </section>
      <section class="card">
        <h3>Entraînements</h3>
        ${groups.length ? groups.map(([k, label]) => `<h4>${label}</h4><ul class="links">${s.sources[k].map(l => `<li>${link(l)}</li>`).join('')}</ul>`).join('')
          : '<p class="hint">Aucun entraînement disponible pour cette SDD.</p>'}
      </section>
      <section class="card">
        <h3>Mes fiches</h3>
        ${fiches.length ? `<ul class="links">${fiches.map(f => `<li><a href="#fiches/${f.id}">${esc(f.titre)}</a></li>`).join('')}</ul>` : '<p class="hint">Aucune fiche rattachée.</p>'}
      </section>`;
  }

  // --- Agenda ------------------------------------------------------------------
  function viewAgenda() {
    const a = state.agenda, t = today();
    const days = Array.from({ length: 14 }, (_, i) => L.addDays(ui.agendaStart, i));
    return `
      <div class="filters">
        <label>SDD par jour <input type="number" min="0" max="50" value="${a.objectif}" data-action="objectif"></label>
        <label>Date de l'examen <input type="date" value="${a.examen || ''}" data-action="examen"></label>
        <button type="button" class="primary" data-action="autoplan">Remplir automatiquement</button>
      </div>
      <p class="hint">Remplit les jours vides à partir d'aujourd'hui : d'abord les SDD jamais faites, puis les rouges, les orange, les vertes. Les jours déjà remplis ne sont pas modifiés.</p>
      <div class="row nav-days">
        <button type="button" data-action="shift" data-k="-14">← 14 jours</button>
        <button type="button" data-action="shift" data-k="0">Aujourd'hui</button>
        <button type="button" data-action="shift" data-k="14">14 jours →</button>
      </div>
      <div class="days">${days.map(d => {
        const items = a.jours[d] || [];
        return `<section class="day${d === t ? ' today' : ''}${d < t ? ' past' : ''}">
          <h4>${fmt(d)} <span class="count">${items.filter(x => x.fait).length}/${items.length}</span></h4>
          <ul>${items.map((x, i) => {
            const s = BY_N.get(x.n);
            return `<li><label><input type="checkbox" ${x.fait ? 'checked' : ''} data-action="check" data-d="${d}" data-n="${x.n}">
              ${pastille(L.statut(state.sdd[x.n]))} <a href="#sdd/${x.n}">${x.n} ${s ? esc(s.intitule) : ''}</a></label>
              <span class="tools"><input type="date" title="Déplacer au…" data-action="move" data-d="${d}" data-i="${i}">
              <button type="button" class="x" title="Retirer" data-action="remove" data-d="${d}" data-i="${i}">×</button></span></li>`;
          }).join('')}</ul>
          <form data-action="add" data-d="${d}"><input type="number" min="1" placeholder="+ n° SDD" aria-label="Ajouter une SDD le ${fmt(d)}"></form>
        </section>`;
      }).join('')}</div>`;
  }

  // --- Progression -------------------------------------------------------------
  function bar(b) {
    const pct = k => (100 * b[k] / b.total).toFixed(1) + '%';
    return `<div class="bar" title="${b.facile} facile · ${b.moyen} moyen · ${b.difficile} difficile · ${b.total - b.faites} jamais">
      <span class="facile" style="width:${pct('facile')}"></span><span class="moyen" style="width:${pct('moyen')}"></span><span class="difficile" style="width:${pct('difficile')}"></span></div>`;
  }
  function table(title, groups, order) {
    return `<section class="card"><h3>${title}</h3><table class="prog">${order.filter(k => groups[k]).map(k =>
      `<tr><th>${esc(k)}</th><td>${groups[k].faites}/${groups[k].total}</td><td>${bar(groups[k])}</td></tr>`).join('')}</table></section>`;
  }
  function viewProgression() {
    const st = L.stats(D, state), total = D.sdd.length;
    const vus = Object.keys(state.gestes).length;
    return `
      <div class="kpis">
        <div><strong>${total - st.jamais}</strong> / ${total} SDD faites</div>
        <div><strong>${st.jamais}</strong> jamais faites</div>
        <div><strong>${D.sdd.reduce((a, s) => a + ((state.sdd[s.n] || { passages: [] }).passages.length), 0)}</strong> passages au total</div>
        <div><strong>${vus}</strong> / ${D.gestes.length} gestes vus</div>
      </div>
      <p class="legend">${['facile', 'moyen', 'difficile', 'jamais'].map(k => `${pastille(k)} ${STATUTS[k]}`).join(' ')}</p>
      ${table('Par famille', st.parFamille, D.familles)}
      ${table('Par matière', st.parMatiere, D.matieres)}`;
  }

  // --- Fiches ------------------------------------------------------------------
  function viewFiches(id) {
    if (ui.edit) return ficheForm(ui.edit);
    const shown = state.fiches.filter(f => !ui.ficheMatiere || f.matiere === ui.ficheMatiere);
    const groups = D.matieres.filter(m => shown.some(f => f.matiere === m));
    return `
      <div class="filters">
        <select data-ui="ficheMatiere">${options(D.matieres, ui.ficheMatiere, 'Toutes les matières')}</select>
        <button type="button" class="primary" data-action="new-fiche">Nouvelle fiche</button>
      </div>
      ${groups.length ? groups.map(m => `<h3>${esc(m)}</h3>${shown.filter(f => f.matiere === m).map(f => ficheCard(f, f.id === id)).join('')}`).join('')
        : '<p class="hint">Aucune fiche pour l’instant. « Nouvelle fiche » pour en créer une.</p>'}`;
  }
  function ficheCard(f, open) {
    return `<details class="card fiche" id="fiche-${f.id}" ${open ? 'open' : ''}><summary><strong>${esc(f.titre)}</strong>
      ${f.sdd.length ? `<span class="meta">SDD ${f.sdd.join(', ')}</span>` : ''}</summary>
      <div class="md">${miniMd(f.texte)}</div>
      ${f.liens.length ? `<ul class="links">${f.liens.map(l => `<li>${link(l)}</li>`).join('')}</ul>` : ''}
      ${f.fichiers.length ? `<ul class="links">${f.fichiers.map(x => `<li><a href="#" data-action="open-file" data-id="${x.id}">📎 ${esc(x.nom)}</a></li>`).join('')}</ul>` : ''}
      ${f.sdd.length ? `<p>${f.sdd.map(n => `<a href="#sdd/${n}">SDD ${n}</a>`).join(' · ')}</p>` : ''}
      <div class="row"><button type="button" data-action="edit-fiche" data-id="${f.id}">Modifier</button>
      <button type="button" class="danger" data-action="del-fiche" data-id="${f.id}">Supprimer</button></div></details>`;
  }
  function ficheForm(f) {
    return `<form class="card fiche-form" data-action="save-fiche">
      <h3>${f.titre ? 'Modifier la fiche' : 'Nouvelle fiche'}</h3>
      <label>Titre <input name="titre" required value="${esc(f.titre)}"></label>
      <label>Matière <select name="matiere" required>${options(D.matieres, f.matiere, '— choisir —')}</select></label>
      <label>Texte <textarea name="texte" rows="12" placeholder="# Titre&#10;- point clé&#10;**important**">${esc(f.texte)}</textarea></label>
      <label>SDD rattachées <input name="sdd" placeholder="ex. 2, 14" value="${esc(f.sddRaw ?? f.sdd.join(', '))}"></label>
      <fieldset><legend>Liens</legend>
        ${f.liens.map((l, i) => `<div class="row">${link(l)} <button type="button" class="x" data-action="del-lien" data-i="${i}">×</button></div>`).join('')}
        <div class="row"><input name="lienLabel" placeholder="Libellé"><input name="lienUrl" type="url" placeholder="https://…">
        <button type="button" data-action="add-lien">Ajouter le lien</button></div></fieldset>
      <fieldset><legend>Fichiers joints</legend>
        ${f.fichiers.map((x, i) => `<div class="row">📎 ${esc(x.nom)} <button type="button" class="x" data-action="del-fichier" data-i="${i}">×</button></div>`).join('')}
        <input type="file" multiple accept=".pdf,image/*" data-action="add-fichiers"></fieldset>
      <p class="error" id="fiche-error"></p>
      <div class="row"><button class="primary">Enregistrer</button><button type="button" data-action="cancel-fiche">Annuler</button></div>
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
    return `<p class="count">${vus} / ${D.gestes.length} vus</p>
      <ul class="checklist">${D.gestes.map(g => `<li><label><input type="checkbox" data-action="geste" data-id="${esc(g.id)}" ${state.gestes[g.id] ? 'checked' : ''}>
        <span class="num">${g.n}</span> ${esc(g.titre)}</label> <a href="${esc(g.url)}" target="_blank" rel="noopener">Voir la vidéo</a>
        ${state.gestes[g.id] ? `<span class="meta">vu le ${fmt(state.gestes[g.id])}</span>` : ''}</li>`).join('')}</ul>`;
  }
  function viewCcb() {
    const groups = [...new Set(D.ccb.map(c => c.concours))].sort((a, b) => (a === 'Autres') - (b === 'Autres'));
    return groups.map(g => `<section class="card"><h3>${esc(g)}</h3><ul class="links">${D.ccb.filter(c => c.concours === g)
      .map(c => `<li>${link({ url: c.url, label: c.titre })}</li>`).join('')}</ul></section>`).join('');
  }

  // --- routeur ------------------------------------------------------------------
  function render() {
    const [tab, arg] = (location.hash.slice(1) || 'sdd').split('/');
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + tab));
    const views = { sdd: () => arg ? viewSddDetail(Number(arg)) : viewSdd(), agenda: viewAgenda, progression: viewProgression,
      fiches: () => viewFiches(arg), gestes: viewGestes, ccb: viewCcb };
    const focus = document.activeElement && document.activeElement.dataset.ui;
    app.innerHTML = (views[tab] || views.sdd)();
    if (focus) { const el = app.querySelector(`[data-ui="${focus}"]`); if (el) { el.focus(); if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); } }
    if (tab === 'fiches' && arg) { const el = document.getElementById('fiche-' + arg); if (el) el.scrollIntoView(); }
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
    const el = ev.target.closest('[data-action]');
    if (!el || el.tagName === 'INPUT' || el.tagName === 'FORM') return;
    const { action } = el.dataset, n = Number(el.dataset.n), a = state.agenda;
    switch (action) {
      case 'export': return doExport();
      case 'passage': L.addPassage(state, n, today()); break;
      case 'undo': L.undoPassage(state, n); break;
      case 'diff': L.setDifficulte(state, n, el.dataset.d); break;
      case 'autoplan': L.autoPlan(D, state, today()); break;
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

  render();
})();
