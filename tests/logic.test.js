const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../site/logic.js');

const sdd = (...ns) => ({ sdd: ns.map(n => ({ n })) });

test('statut', () => {
  assert.equal(L.statut(undefined), 'jamais');
  assert.equal(L.statut({ passages: [], difficulte: null }), 'jamais');
  assert.equal(L.statut({ passages: ['2026-12-01'], difficulte: null }), 'moyen');
  assert.equal(L.statut({ passages: ['2026-12-01'], difficulte: 'facile' }), 'facile');
});

test('passages et difficulté', () => {
  const s = L.emptyState();
  L.addPassage(s, 7, '2026-12-01');
  L.addPassage(s, 7, '2026-12-02');
  L.undoPassage(s, 7);
  assert.deepEqual(s.sdd[7].passages, ['2026-12-01']);
  L.setDifficulte(s, 7, 'difficile');
  assert.equal(L.statut(s.sdd[7]), 'difficile');
});

test('autoPlan ordre', () => {
  const s = L.emptyState(); s.agenda.objectif = 2;
  L.addPassage(s, 1, '2026-12-01'); L.setDifficulte(s, 1, 'difficile');
  L.addPassage(s, 2, '2026-12-01'); L.setDifficulte(s, 2, 'facile');
  L.autoPlan(sdd(1, 2, 3, 4), s, '2026-12-13');
  assert.deepEqual(s.agenda.jours['2026-12-13'].map(x => x.n), [3, 4]);
  assert.deepEqual(s.agenda.jours['2026-12-14'].map(x => x.n), [1, 2]);
});

test('autoPlan : facile le plus ancien d’abord, puis nouveau tour', () => {
  const s = L.emptyState(); s.agenda.objectif = 1; s.agenda.examen = '2026-12-16';
  L.addPassage(s, 1, '2026-12-05'); L.setDifficulte(s, 1, 'facile');
  L.addPassage(s, 2, '2026-12-01'); L.setDifficulte(s, 2, 'facile');
  L.autoPlan(sdd(1, 2), s, '2026-12-13');
  assert.deepEqual(Object.keys(s.agenda.jours).sort(), ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16']);
  assert.deepEqual(['13', '14', '15', '16'].map(d => s.agenda.jours['2026-12-' + d][0].n), [2, 1, 2, 1]);
});

test('autoPlan garde les jours remplis', () => {
  const s = L.emptyState(); s.agenda.objectif = 1; s.agenda.examen = '2026-12-14';
  s.agenda.jours['2026-12-13'] = [{ n: 9, fait: false }];
  L.autoPlan(sdd(1), s, '2026-12-13');
  assert.deepEqual(s.agenda.jours['2026-12-13'], [{ n: 9, fait: false }]);
  assert.deepEqual(s.agenda.jours['2026-12-14'], [{ n: 1, fait: false }]);
});

test('autoPlan sans examen : horizon 60 jours', () => {
  const s = L.emptyState(); s.agenda.objectif = 1;
  L.autoPlan(sdd(1), s, '2026-12-13');
  assert.equal(Object.keys(s.agenda.jours).length, 60);
});

test('autoPlan_degenerate', () => {
  const s = L.emptyState(); s.agenda.objectif = 0;
  L.autoPlan(sdd(1), s, '2026-12-13');
  assert.deepEqual(s.agenda.jours, {});
  s.agenda.objectif = 3; s.agenda.examen = '2026-12-01';
  L.autoPlan(sdd(1), s, '2026-12-13');
  assert.deepEqual(s.agenda.jours, {});
  s.agenda.examen = null;
  L.autoPlan({ sdd: [] }, s, '2026-12-13');
  assert.deepEqual(s.agenda.jours, {});
});

test('checkPlanned', () => {
  const s = L.emptyState();
  s.agenda.jours['2026-12-13'] = [{ n: 5, fait: false }];
  L.checkPlanned(s, '2026-12-13', 5, true);
  assert.deepEqual(s.sdd[5].passages, ['2026-12-13']);
  assert.equal(s.agenda.jours['2026-12-13'][0].fait, true);
  L.checkPlanned(s, '2026-12-13', 5, false);
  assert.deepEqual(s.sdd[5].passages, []);
  assert.equal(s.agenda.jours['2026-12-13'][0].fait, false);
});

test('stats', () => {
  const data = { sdd: [
    { n: 1, famille: 'Prévention', matieres: ['HGE', 'Pneumologie'] },
    { n: 2, famille: 'Prévention', matieres: ['HGE'] }] };
  const s = L.emptyState(); L.addPassage(s, 1, '2026-12-01');
  const st = L.stats(data, s);
  assert.deepEqual(st.parMatiere.HGE, { faites: 1, total: 2, facile: 0, moyen: 1, difficile: 0 });
  assert.deepEqual(st.parMatiere.Pneumologie, { faites: 1, total: 1, facile: 0, moyen: 1, difficile: 0 });
  assert.equal(st.parFamille['Prévention'].total, 2);
  assert.equal(st.jamais, 1);
});

test('import_rejects_garbage', () => {
  assert.throws(() => L.importState('pas du json'), /Sauvegarde invalide/);
  assert.throws(() => L.importState('{"app":"autre","version":1}'), /Sauvegarde invalide/);
  assert.throws(() => L.importState('{"app":"ecos","version":2,"state":{}}'), /Sauvegarde invalide/);
  assert.throws(() => L.importState('{"app":"ecos","version":1}'), /Sauvegarde invalide/);
});

test('export/import aller-retour', () => {
  const s = L.emptyState(); L.addPassage(s, 3, '2026-12-01');
  const files = [{ id: 'f1', nom: 'a.pdf', type: 'application/pdf', base64: 'JVBERg==' }];
  const back = L.importState(L.exportState(s, files));
  assert.deepEqual(back.state, s);
  assert.deepEqual(back.files, files);
});

test('import rejette les champs null (review I2)', () => {
  const bad = { app: 'ecos', version: 1, state: { version: 1, sdd: null, agenda: { objectif: 1, examen: null, jours: null }, gestes: null, fiches: [] } };
  assert.throws(() => L.importState(JSON.stringify(bad)), /Sauvegarde invalide/);
});

test('import rejette un fichier joint sans base64 (review I2)', () => {
  const s = L.emptyState();
  assert.throws(() => L.importState(L.exportState(s, [{ id: 'f1', nom: 'a.pdf', type: 'application/pdf' }])), /Sauvegarde invalide/);
  assert.throws(() => L.importState(L.exportState(s, [{ id: 'f1', nom: 'a.pdf', type: 'x', base64: '%%%' }])), /Sauvegarde invalide/);
});

test('autoPlan plafonne l’horizon à 365 jours (review I3)', () => {
  const s = L.emptyState(); s.agenda.objectif = 1; s.agenda.examen = '2207-01-01';
  L.autoPlan(sdd(1), s, '2026-12-13');
  assert.equal(Object.keys(s.agenda.jours).length, 365);
});

test('clearAgenda : retire le non-fait à partir d’aujourd’hui, garde le passé et le fait', () => {
  const s = L.emptyState();
  s.agenda.jours['2026-12-12'] = [{ n: 1, fait: false }];
  s.agenda.jours['2026-12-13'] = [{ n: 2, fait: true }, { n: 3, fait: false }];
  s.agenda.jours['2026-12-14'] = [{ n: 4, fait: false }];
  L.clearAgenda(s, '2026-12-13');
  assert.deepEqual(s.agenda.jours, {
    '2026-12-12': [{ n: 1, fait: false }],
    '2026-12-13': [{ n: 2, fait: true }],
  });
});

test('replan : vide puis recharge par priorité, complète aujourd’hui sans redonner ce qui est fait', () => {
  const s = L.emptyState(); s.agenda.objectif = 2; s.agenda.examen = '2026-12-14';
  L.addPassage(s, 1, '2026-12-01'); L.setDifficulte(s, 1, 'facile');
  L.addPassage(s, 2, '2026-12-01'); L.setDifficulte(s, 2, 'difficile');
  s.agenda.jours['2026-12-13'] = [{ n: 3, fait: true }, { n: 1, fait: false }];
  L.addPassage(s, 3, '2026-12-13');
  s.agenda.jours['2026-12-14'] = [{ n: 1, fait: false }, { n: 2, fait: false }];
  L.replan(sdd(1, 2, 3, 4), s, '2026-12-13');
  // file : 4 (jamais) → 2 (difficile) → 3 (moyen, vu aujourd'hui) → 1 (facile)
  assert.deepEqual(s.agenda.jours['2026-12-13'], [{ n: 3, fait: true }, { n: 4, fait: false }]);
  assert.deepEqual(s.agenda.jours['2026-12-14'].map(x => x.n), [2, 3]);
});
