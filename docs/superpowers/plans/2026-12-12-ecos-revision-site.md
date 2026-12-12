# Site de révision ECOS — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un site local (ouvert en `file://`) qui regroupe les 356 SDD et leurs entraînements (CREPE, nationaux), et suit progression, agenda, fiches perso, gestes ICAP et annales CCB.

**Architecture:** Un script Python stdlib (`tools/build_data.py`) fusionne les sources en `site/data.js` (`window.ECOS_DATA`). Le site est HTML/CSS/JS vanilla en scripts classiques (pas de modules ES : bloqués en `file://`). La logique pure (`site/logic.js`) est testée sous Node ; l'état vit dans `localStorage`, les fichiers joints dans IndexedDB.

**Tech Stack:** Python 3.12 stdlib (`zipfile`, `xml.etree`, `urllib`, `unittest`), Node 24 (`node:test`, tests seulement), HTML/CSS/JS vanilla. Aucune dépendance.

**Spec:** `docs/superpowers/specs/2026-12-12-ecos-revision-site-design.md`

## Global Constraints
- Interface en français, pensée pour une utilisatrice qui n'a pas construit le site.
- Ouvrable en double-cliquant `site/index.html` dans Chrome : aucun `fetch` local, aucun `import`/`export` ES.
- Zéro dépendance (ni pip, ni npm).
- Jointure des sources **par numéro de SDD** ; intitulé, famille et matières viennent du tableur perso.
- Couleurs de difficulté : facile = vert, moyen = orange, difficile = rouge, jamais fait = gris.
- Dépôt GitHub privé : `data/sources/` et `site/data.js` sont versionnés.
- Messages de commit terminés par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. **Restaurer un fichier invalide** (pas du JSON, mauvaise version) → message d'erreur, état actuel intact. Test : Task 4 `test_import_rejects_garbage`.
2. **Source réseau indisponible au build** (titre Drive privé, timeout) → libellé de repli (texte de cellule ou `Fichier <id8>`), le build continue. Test : Task 3 `test_title_fallback`.
3. **Matière inconnue dans le tableur perso** → le build échoue en listant les valeurs inconnues, au lieu de créer une matière fantôme. Test : Task 2 `test_unknown_matiere_raises`.
4. **Agenda avec objectif 0 ou date d'examen passée** → aucun jour planifié, pas de boucle infinie. Test : Task 4 `test_autoplan_degenerate`.
5. **Même fichier Drive dans plusieurs sources** → une seule entrée par source, dédupliquée par id Drive. Test : Task 3 `test_dedupe_by_drive_id`.

---

## File Structure
```
tools/xlsx_links.py      lecture xlsx → lignes {sdd, cells, links}
tools/build_data.py     normalisation, récupération, fusion → site/data.js
tools/crepe-export.js   (existant) export des pages CREPE depuis le Chrome connecté
tests/test_build.py     tests Python (unittest)
tests/fixtures/         recap.xlsx (copie du RECAP public), icap.html
tests/logic.test.js     tests Node de site/logic.js
site/index.html  site/style.css
site/logic.js           fonctions pures (statut, stats, agenda, sauvegarde)
site/store.js           localStorage + IndexedDB
site/app.js             rendu des onglets et événements
site/data.js            généré
data/sources/           tableau-perso.xlsx, crepe-export.json
data/cache/drive_titles.json   cache id Drive → nom
```

---

### Task 1: Lecteur xlsx avec hyperliens

**Files:** Create `tools/xlsx_links.py`, `tests/test_build.py`, `tests/fixtures/recap.xlsx` (télécharger `https://docs.google.com/spreadsheets/d/16rHd2E4iDHZZPmzR2yjwOmG8-FAxzlj_vnRdV0UBGSQ/export?format=xlsx`)

**Interfaces:**
- Produces: `read_rows(path_or_bytes) -> list[dict]` ; chaque dict `{"sdd": int, "cells": list[str], "links": list[{"label": str, "url": str}]}`. Seules les lignes dont la 1re cellule est un entier sont gardées (couvre l'en-tête « N° » des nationaux/RECAP et les en-têtes « Liste des SDD … » / « SDD » des tableurs matière). `links` = cellules ayant un hyperlien, dans l'ordre des colonnes, libellé = texte de la cellule.

- [ ] **Step 1: Write the failing test**
```python
class XlsxTest(unittest.TestCase):
    def test_recap_rows(self):
        rows = read_rows(FIX / "recap.xlsx")
        self.assertEqual(len(rows), 356)
        r2 = next(r for r in rows if r["sdd"] == 2)
        self.assertEqual(r2["cells"][1], "Diarrhée")
        self.assertTrue(r2["links"][0]["label"].startswith("ECOS_HGE_3"))
        self.assertIn("drive.google.com", r2["links"][0]["url"])
        self.assertEqual(sum(len(r["links"]) for r in rows), 276)
```
- [ ] **Step 2:** `python3 -m unittest tests.test_build -v` → FAIL (import error).
- [ ] **Step 3:** Implémenter `read_rows` : `sharedStrings.xml` pour le texte, `xl/worksheets/sheet1.xml` (`<c r="D3" t="s">`), `<hyperlinks><hyperlink ref="D3" r:id="rIdN">` résolu via `xl/worksheets/_rels/sheet1.xml.rels`. Première feuille seulement.
- [ ] **Step 4:** Relancer → PASS.
- [ ] **Step 5:** Commit `feat: lecteur xlsx avec hyperliens`.

### Task 2: Tableur perso et normalisation des matières

**Files:** Modify `tools/build_data.py` (create), `tests/test_build.py`

**Interfaces:**
- Consumes: `read_rows`.
- Produces: `MATIERES: list[str]` (liste fermée triée) ; `normalize_matieres(raw: str) -> list[str]` ; `load_perso(path) -> list[{"n": int, "famille": str, "intitule": str, "matieres": list[str]}]` ; `UnknownMatiere(ValueError)` avec l'attribut `values: list[str]`.

Valeurs fixées : `MATIERES` = les 29 formes du tableur perso telles qu'écrites (HGE, Cardiologie, Pneumologie, Néphrologie, Urologie, Gynécologie, Pédiatrie, Gériatrie, Neurologie, Psychiatrie, Dermatologie, ORL, CMF, Ophtalmologie, Infectiologie, Hématologie, Oncologie, Médecine interne, Endocrinologie, Nutrition, Rhumato Ortho MPR, Urgences, Réanimation, Médecine générale, Santé publique, Médecine légale, Médecine du travail, Imagerie, Divers). Découpe sur `,` et ` - `, `strip()`, puis alias :
`Santé pub→[Santé publique]`, `réa→[Réanimation]`, `Onco→[Oncologie]`, `Médecine lég- Méd du W→[Médecine légale, Médecine du travail]`, `Onco-hélato-med int→[Oncologie, Hématologie, Médecine interne]`, `Endoc- Nutri→[Endocrinologie, Nutrition]`, `Hémato- Méd int→[Hématologie, Médecine interne]`, `Nutrition-hémato-onco→[Nutrition, Hématologie, Oncologie]`. Résultat dédupliqué, ordre conservé. Intitulés `strip()`.

- [ ] **Step 1: Write the failing tests**
```python
def test_normalize(self):
    self.assertEqual(normalize_matieres("Néphrologie,Urologie"), ["Néphrologie", "Urologie"])
    self.assertEqual(normalize_matieres("HGE - Pneumologie"), ["HGE", "Pneumologie"])
    self.assertEqual(normalize_matieres("Onco-hélato-med int"), ["Oncologie", "Hématologie", "Médecine interne"])
def test_unknown_matiere_raises(self):
    with self.assertRaises(UnknownMatiere) as c: normalize_matieres("Cardio, Truc")
    self.assertEqual(c.exception.values, ["Cardio", "Truc"])
def test_load_perso(self):
    s = load_perso(ROOT / "data/sources/tableau-perso.xlsx")
    self.assertEqual(len(s), 356)
    self.assertEqual({x["famille"] for x in s}, {"Situations cliniques", "Prise en charge", "Données paracliniques", "Situations diverses", "Prévention"})
    self.assertEqual(s[101]["matieres"], ["Néphrologie", "Urologie"])  # SDD 102 Hématurie
```
- [ ] **Step 2:** Lancer → FAIL.
- [ ] **Step 3:** Implémenter. `load_perso` collecte toutes les valeurs inconnues avant de lever une seule `UnknownMatiere`.
- [ ] **Step 4:** Lancer → PASS.
- [ ] **Step 5:** Commit `feat: tableur perso et matières normalisées`.

### Task 3: Fusion des sources → `site/data.js`

**Files:** Modify `tools/build_data.py`, `tests/test_build.py` ; Create `tests/fixtures/icap.html` (copie de la page ICAP), `data/cache/drive_titles.json`, `site/data.js` (généré)

**Interfaces:**
- Consumes: `read_rows`, `load_perso`, `MATIERES`.
- Produces: `drive_id(url) -> str | None` (`/d/<id>` ou `id=<id>`) ; `merge(perso, sources: dict[str, list[row]], crepe_pages: list[dict], titles: dict[str,str]) -> dict` ; `parse_icap(html) -> list[{"n": int, "titre": str, "url": str}]` triée par `n` ; `parse_ccb(files: list[{"id","titre"}]) -> list[{"concours": str, "titre": str, "url": str}]` ; `fetch_title(id, cache) -> str` ; `main()` écrit `site/data.js` = `window.ECOS_DATA = <json>;`.

Forme de `ECOS_DATA` (consommée par Tasks 4–8) :
```js
{ generatedAt: "ISO", matieres: [..], familles: [..],
  sdd: [{ n, intitule, famille, matieres, sources: { crepe: [{label,url}], medecins: [..], etudiants: [..] } }],
  autresCrepe: { "<matière>": [{label,url}] },
  gestes: [{ id: "<slug>", n, titre, url }],
  ccb: [{ concours: "CCB1 24-25", titre: "Station 2", url }] }
```
Valeurs fixées :
- Sources : `medecins` = `1OegHlax5xGYjqrsfr-tq7v-2-GmV8wkM-Vepqz4XPdM`, `etudiants` = `1NK-wG4nHeGjvFSKj3ZkOk-j7E8ZN3U2xd-UGr4RMCqk`, `crepe` = RECAP `16rHd2E4iDHZZPmzR2yjwOmG8-FAxzlj_vnRdV0UBGSQ` + chaque tableur `spreadsheets/d/<id>` trouvé dans `crepe-export.json` (`pages[].drive`), tous via `…/export?format=xlsx`.
- Dédup par `drive_id` (repli : URL) à l'intérieur d'une même source.
- `autresCrepe` : fichiers `/file/d/` des pages matière absents de tout `sources.crepe`, rangés selon le titre de page (préfixe `Tutorat CREPE - ` et suffixe ` ECOS` retirés) : Cardiologie, Pneumologie, HGE, Urologie, Médecine légale, Neurologie, ORL, Ophtalmologie, Psychiatrie, Néphrologie, Dermatologie, Hématologie, Oncologie, Gynécologie, Endocrinologie, Médecine interne, Pédiatrie, Gériatrie à l'identique ; `Maladie infectieuse→Infectiologie` ; `Rhumatologie` et `Orthopédie→Rhumato Ortho MPR` ; `Urgences et réanimation→Urgences`. Libellé = `fetch_title`.
- CCB : fichiers `/file/d/` de la page « Annales CCB Rennes », titre via `fetch_title`. Regex `^(CCB\d+ \d{2}-\d{2}) (.+?)(\.pdf)?$` → `concours`, `titre` ; sinon concours `Autres`.
- ICAP : liens `video.univ-lyon1.fr/videos/<slug>/` ; `n` = préfixe numérique du slug ; `titre` = texte du lien s'il n'est pas vide, sinon slug sans préfixe, tirets → espaces, initiale en capitale. 36 attendus.
- `fetch_title` : GET `https://drive.google.com/file/d/<id>/view`, `<title>` sans ` - Google Drive`, timeout 10 s, cache `data/cache/drive_titles.json` ; en cas d'échec → `Fichier <8 premiers caractères de l'id>`, sans mise en cache.

- [ ] **Step 1: Write the failing tests**
```python
def test_dedupe_by_drive_id(self):
    row = {"sdd": 1, "cells": [], "links": [
        {"label": "A", "url": "https://drive.google.com/file/d/X123/view?usp=sharing"},
        {"label": "A bis", "url": "https://drive.google.com/open?id=X123"}]}
    d = merge(PERSO_MIN, {"crepe": [row], "medecins": [], "etudiants": []}, [], {})
    self.assertEqual(len(d["sdd"][0]["sources"]["crepe"]), 1)
def test_autres_crepe(self):
    page = {"title": "Tutorat CREPE - Maladie infectieuse ECOS", "drive": ["https://drive.google.com/file/d/ZZZ/view"]}
    d = merge(PERSO_MIN, {"crepe": [], "medecins": [], "etudiants": []}, [page], {"ZZZ": "ECOS_MAL INF_9.pdf"})
    self.assertEqual(d["autresCrepe"]["Infectiologie"], [{"label": "ECOS_MAL INF_9.pdf", "url": "https://drive.google.com/file/d/ZZZ/view"}])
def test_title_fallback(self):
    with mock.patch("urllib.request.urlopen", side_effect=OSError):
        self.assertEqual(fetch_title("1abcdefghijk", {}), "Fichier 1abcdefg")
def test_icap(self):
    g = parse_icap((FIX / "icap.html").read_text())
    self.assertEqual(len(g), 36); self.assertEqual(g[0]["n"], 0); self.assertEqual(g[-1]["n"], 35)
def test_ccb(self):
    c = parse_ccb([{"id": "a", "titre": "CCB1 24-25 Station 2.pdf"}])
    self.assertEqual((c[0]["concours"], c[0]["titre"]), ("CCB1 24-25", "Station 2"))
```
(`PERSO_MIN = [{"n": 1, "famille": "Situations cliniques", "intitule": "Constipation", "matieres": ["HGE"]}]`.)
- [ ] **Step 2:** Lancer → FAIL.
- [ ] **Step 3:** Implémenter les fonctions et `main()` (`python3 tools/build_data.py`), qui affiche un résumé : nb SDD, liens par source, nb `autresCrepe`, nb gestes, nb CCB.
- [ ] **Step 4:** Lancer les tests → PASS ; puis `python3 tools/build_data.py` → attendu environ : 356 SDD, médecins 89, étudiants 134, crepe ≥ 276, gestes 36, ccb 35.
- [ ] **Step 5:** Commit `feat: fusion des sources en site/data.js` (inclut `site/data.js` et le cache).

### Task 4: Logique pure (`site/logic.js`)

**Files:** Create `site/logic.js`, `tests/logic.test.js`

**Interfaces:**
- Produces (global `ECOS_LOGIC`, et `module.exports` si `module` existe) :
  - État : `emptyState() -> { version: 1, sdd: { [n]: { passages: string[] /*ISO date*/, difficulte: null|"facile"|"moyen"|"difficile" } }, agenda: { objectif: number, examen: string|null, jours: { "YYYY-MM-DD": [{ n, fait: boolean }] } }, gestes: { [id]: string /*date vu*/ }, fiches: [{ id, titre, matiere, texte, liens: [{label,url}], fichiers: [{ id, nom, type }], sdd: number[] }] }`
  - `statut(entry) -> "jamais"|"facile"|"moyen"|"difficile"` (passages sans difficulté → `"moyen"`).
  - `addPassage(state, n, dateISO)`, `undoPassage(state, n)`, `setDifficulte(state, n, d)` : modifient et renvoient `state`.
  - `stats(data, state) -> { parMatiere: {[m]: {faites, total}}, parFamille: {...}, jamais: number }`.
  - `autoPlan(data, state, todayISO) -> state` : remplit les jours à partir d'aujourd'hui, sans toucher aux jours déjà non vides, `objectif` SDD par jour ; ordre jamais → difficile → moyen → facile (facile : plus ancien dernier passage d'abord), égalité par `n` ; nouveau tour quand toutes ont été placées ; si `examen`, rien au-delà ; sans examen, horizon 60 jours.
  - `checkPlanned(state, dateISO, n, fait)` : `fait=true` ajoute un passage daté `dateISO`, `false` retire ce passage.
  - `exportState(state, files) -> string` (JSON `{ app: "ecos", version: 1, state, files: [{id, nom, type, base64}] }`) ; `importState(text) -> { state, files }` qui lève `Error("Sauvegarde invalide")` si le JSON est cassé, si `app !== "ecos"` ou si `version !== 1`.

- [ ] **Step 1: Write the failing tests** (`node --test tests/`)
```js
test('statut', () => {
  assert.equal(L.statut(undefined), 'jamais');
  assert.equal(L.statut({ passages: ['2026-12-01'], difficulte: null }), 'moyen');
});
test('autoPlan ordre', () => {
  const data = { sdd: [1, 2, 3, 4].map(n => ({ n })) };
  const s = L.emptyState(); s.agenda.objectif = 2;
  L.addPassage(s, 1, '2026-12-01'); L.setDifficulte(s, 1, 'difficile');
  L.addPassage(s, 2, '2026-12-01'); L.setDifficulte(s, 2, 'facile');
  L.autoPlan(data, s, '2026-12-13');
  assert.deepEqual(s.agenda.jours['2026-12-13'].map(x => x.n), [3, 4]);
  assert.deepEqual(s.agenda.jours['2026-12-14'].map(x => x.n), [1, 2]);
});
test('autoPlan garde les jours remplis', () => { /* jour 13 pré-rempli [{n:9}] → inchangé */ });
test('autoPlan_degenerate', () => {
  const s = L.emptyState(); s.agenda.objectif = 0;
  L.autoPlan({ sdd: [{ n: 1 }] }, s, '2026-12-13');
  assert.deepEqual(s.agenda.jours, {});
  s.agenda.objectif = 3; s.agenda.examen = '2026-12-01';
  L.autoPlan({ sdd: [{ n: 1 }] }, s, '2026-12-13');
  assert.deepEqual(s.agenda.jours, {});
});
test('checkPlanned', () => { /* fait=true → 1 passage le 2026-12-13 ; false → 0 */ });
test('import_rejects_garbage', () => {
  assert.throws(() => L.importState('pas du json'), /Sauvegarde invalide/);
  assert.throws(() => L.importState('{"app":"autre","version":1}'), /Sauvegarde invalide/);
});
test('export/import aller-retour', () => { /* état + 1 fichier → identique après import */ });
test('stats', () => { /* SDD à 2 matières compte dans les deux */ });
```
- [ ] **Step 2:** `node --test tests/` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5:** Commit `feat: logique progression, agenda, sauvegarde`.

### Task 5: Stockage + coquille du site + onglet SDD

**Files:** Create `site/store.js`, `site/index.html`, `site/style.css`, `site/app.js`

**Interfaces:**
- Consumes: `ECOS_DATA`, `ECOS_LOGIC`.
- Produces (global `ECOS_STORE`) : `load() -> state` (clé `localStorage` `ecos.state.v1`, `emptyState()` si absente) ; `save(state)` ; `putFile(blob, nom) -> Promise<id>`, `getFile(id) -> Promise<Blob>`, `deleteFile(id)`, `allFiles() -> Promise<[{id,nom,type,blob}]>` (IndexedDB `ecos`, store `files`). `app.js` expose `render()` et un routeur par hash (`#sdd`, `#agenda`, `#progression`, `#fiches`, `#gestes`, `#ccb`, `#sdd/<n>`).
- Ordre des scripts dans `index.html` : `data.js`, `logic.js`, `store.js`, `app.js`.

- [ ] **Step 1:** Coquille : en-tête avec les 6 onglets, et boutons **Sauvegarder** / **Restaurer** dans l'en-tête. Restaurer : sélecteur de fichier → `importState` → `confirm("Remplacer toutes les données actuelles ?")` → remplacement ; en cas d'erreur, `alert` du message et rien ne change.
- [ ] **Step 2:** Onglet SDD : filtres matière / famille / statut, recherche (n° ou intitulé, sans tenir compte des accents ni de la casse), lignes comme dans la maquette du spec (pastille, n°, intitulé, matières, `×passages`, `CREPE k · Nat k`). Quand un filtre matière est actif et que `autresCrepe[matière]` existe, afficher la rubrique « Autres stations CREPE » sous la liste.
- [ ] **Step 3:** Détail `#sdd/<n>` : entraînements groupés « CREPE », « National — validé médecins », « National — validé étudiants » (liens `target=_blank`), « Aucun entraînement disponible » si les trois sont vides, boutons `+1 passage`, `Annuler le dernier`, choix de difficulté en 3 boutons de couleur, liste des dates, fiches liées.
- [ ] **Step 4: Vérifier** dans Chrome (`file:///home/dnbh7461/Documents/ECOS/site/index.html`) : la SDD 2 affiche les liens CREPE et nationaux ; un +1 et une difficulté survivent au rechargement ; Sauvegarder puis Restaurer redonne le même état ; restaurer un `.txt` affiche l'erreur et ne change rien. Console sans erreur.
- [ ] **Step 5:** Commit `feat: onglet SDD, progression, sauvegarde`.

### Task 6: Onglets Agenda et Progression

**Files:** Modify `site/app.js`, `site/style.css`

- [ ] **Step 1:** Agenda : champs « SDD par jour » et « Date de l'examen » (facultatif), bouton **Remplir automatiquement** (`autoPlan`), vue de 14 jours à partir d'aujourd'hui avec navigation ±14 jours. Chaque SDD planifiée a une case à cocher (`checkPlanned`), un bouton retirer et un sélecteur « déplacer au … » (date). Ajout manuel d'une SDD à un jour (champ n°). Les jours passés restent affichés tels quels.
- [ ] **Step 2:** Progression : totaux faites / total et jamais faites ; tableau par famille et par matière avec barre de répartition colorée (gris / vert / orange / rouge).
- [ ] **Step 3: Vérifier** dans Chrome : objectif 5, remplir → 5 SDD par jour sur 14 jours, jamais faites d'abord ; cocher une SDD → son compteur passe à ×1 dans l'onglet SDD ; un nouveau « Remplir » ne modifie pas les jours déjà remplis.
- [ ] **Step 4:** Commit `feat: agenda et progression`.

### Task 7: Onglet Fiches

**Files:** Modify `site/app.js`, `site/style.css`

- [ ] **Step 1:** Liste groupée par matière, avec filtre. Formulaire : titre, matière (liste `MATIERES`), texte (`textarea` ; affichage avec mise en forme légère : lignes `# ` → titre, `- ` → puce, `**gras**`, après échappement HTML), liens (libellé + URL, ajout et retrait), fichiers joints (`input type=file multiple accept=".pdf,image/*"` → `putFile`), SDD rattachées (n° séparés par des virgules ; les n° inconnus sont refusés avec un message).
- [ ] **Step 2:** Ouvrir une pièce jointe : `URL.createObjectURL(await getFile(id))` dans un nouvel onglet. Supprimer une fiche supprime aussi ses fichiers (`confirm`).
- [ ] **Step 3: Vérifier** : créer une fiche HGE avec un PDF et la SDD 2 → visible dans Fiches et dans le détail de la SDD 2 ; le PDF s'ouvre ; Sauvegarder → vider les données du site (DevTools → Application → Clear site data) → Restaurer → fiche et PDF reviennent.
- [ ] **Step 4:** Commit `feat: fiches perso`.

### Task 8: Onglets Gestes et Annales CCB + README

**Files:** Modify `site/app.js`, `site/style.css`, `README.md`

- [ ] **Step 1:** Gestes : liste des 36 vidéos dans l'ordre `n`, avec case « vu » (enregistre la date du jour ; décocher efface) et compteur « vus / 36 ».
- [ ] **Step 2:** Annales CCB : groupées par `concours`, liens vers les stations.
- [ ] **Step 3:** README (en français) : ouvrir le site, mettre à jour les données (relancer `tools/crepe-export.js` dans Chrome connecté si CREPE change, copier le JSON dans `data/sources/crepe-export.json`, puis `python3 tools/build_data.py`), sauvegarder régulièrement, et préciser qu'une mise en ligne doit se faire derrière un accès protégé (liens CREPE).
- [ ] **Step 4: Vérifier** : cocher un geste, recharger → toujours coché ; 35 stations CCB visibles. `python3 -m unittest tests.test_build` et `node --test tests/` → PASS.
- [ ] **Step 5:** Commit `feat: gestes, annales CCB, README`.
