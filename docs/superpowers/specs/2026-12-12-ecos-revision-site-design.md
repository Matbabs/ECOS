# Site de révision ECOS — design

## Intention
Un seul site qui regroupe toutes les ressources de préparation aux ECOS d'une étudiante en médecine (Rennes) et suit son travail. Construit par Matisse pour quelqu'un d'autre : il doit se comprendre sans explication. Aujourd'hui les ressources sont éparpillées entre un tableur perso, 2 tableurs nationaux, le site Google du Tutorat CREPE (24 sous-pages) et la page vidéos ICAP.

## Objectifs
- Les 356 SDD (situations de départ), classées par **matière** et par **famille**, avec pour chacune tous les entraînements disponibles, groupés par source.
- **Progression** : nombre de passages (avec dates) et difficulté 3 niveaux, en couleur.
- **Agenda** : objectif de N SDD/jour, remplissage automatique, ajustement manuel.
- **Fiches perso** classées par matière.
- **Gestes** : vidéos ICAP avec case « vu ».
- **Annales CCB** Rennes.

## Non-objectifs
- Synchronisation multi-appareils, comptes, serveur (un seul appareil).
- Lire/indexer le contenu des PDF d'entraînement : on ne fait que lier.
- Rattacher les annales CCB aux SDD (la source ne donne pas la correspondance).

## Anti-objectifs
- Perdre la progression (cache vidé, changement d'adresse) → sauvegarde/restauration obligatoire.
- Publier les liens CREPE (contenu interne au tutorat) sur une page publique.
- Devoir installer quoi que ce soit pour utiliser le site.

## Contraintes
- Ouverture en `file://` dans Chrome : pas de `fetch` de JSON local → les données sont un fichier `data.js` (`window.ECOS_DATA = …`).
- Doit pouvoir être hébergé plus tard tel quel (statique), **uniquement derrière un accès protégé** (mot de passe / accès réservé) puisque `data.js` contient les liens CREPE : pas de mode « public » à construire. Changement d'origine = données navigateur séparées → passe par Sauvegarder/Restaurer.
- Les pages CREPE exigent une session Google (compte n°3, `authuser=3`) et Google refuse la connexion dans un navigateur automatisé. Les tableurs et fichiers Drive qu'elles contiennent sont, eux, publics par lien.

## Approches considérées
- **A. Site statique local + script de fusion des données** — retenue. Simple, gratuit, rien de public, hébergeable plus tard.
- B. Même site hébergé dès maintenant — rejeté : aucun gain sur un seul appareil, et exposerait les liens CREPE.
- C. Google Sheets comme base + interface — rejeté : reproduit l'éparpillement actuel, agenda et vues couleur pénibles.

## Sources de données (vérifiées le 2026-12-12)
| Source | Accès | Contenu |
|---|---|---|
| Tableur perso `Tableau final ECOS.xlsx` (copie dans `data/sources/`) | fichier local | 356 SDD : n°, famille (5), intitulé, matières (texte libre, séparées par `,` ou ` - `) |
| National validé médecins `1OegHlax5xGYjqrsfr-tq7v-2-GmV8wkM-Vepqz4XPdM` | public, export xlsx | n°, situation, spécialité, « Situation 1..9 » (texte + hyperlien Drive), 89 liens |
| National validé étudiants `1NK-wG4nHeGjvFSKj3ZkOk-j7E8ZN3U2xd-UGr4RMCqk` | public, export xlsx | même structure, 134 liens |
| RECAP ECOS CREPE `16rHd2E4iDHZZPmzR2yjwOmG8-FAxzlj_vnRdV0UBGSQ` | public, export xlsx | même structure, 166 SDD couvertes, 276 liens |
| Pages CREPE (24 matières, annales CCB…) | privé → `tools/crepe-export.js` lancé dans le Chrome de l'utilisatrice → `crepe-export.json` | URLs `drive.google.com/file/d/<id>` par page ; noms récupérables publiquement (`<title>` de la page Drive) |
| ICAP `https://icap.univ-lyon1.fr/projets/realisations/preparation-ecos` | public | 36 vidéos `video.univ-lyon1.fr/videos/<slug>/` |

Les hyperliens des xlsx sont dans `xl/worksheets/_rels/sheet1.xml.rels` (cellules → `r:id`). Le texte de cellule sert de libellé.

## Ce qui a été décidé
**Structure** : HTML + CSS + JavaScript vanilla, sans build ni dépendance. Onglets : SDD · Agenda · Progression · Fiches · Gestes · Annales CCB.

**Script de construction** (`tools/build_data.py`, Python stdlib) : télécharge les 3 tableurs publics, lit le tableur perso, le `crepe-export.json` et la page ICAP, résout les noms des fichiers Drive, et écrit `site/data.js`. Il relance proprement une mise à jour. Les matières sont normalisées vers une liste fermée (ex. « Santé pub » → Santé publique, « réa » → Réanimation, « Onco-hélato-med int » → Oncologie + Hématologie + Médecine interne). Une SDD à plusieurs matières apparaît dans chacune. La jointure se fait **par numéro de SDD** ; l'intitulé et la famille viennent du tableur perso.

**Rattachement des fichiers CREPE aux SDD** *(choix du concepteur)* : entraînements CREPE d'une SDD = liens du RECAP ∪ liens des tableurs intégrés par matière (7 trouvés, publics, colonnes « SDD, Nom SDD, Lien(s) ECOS CREPE »), dédupliqués par id Drive. Mesuré : sur les 219 fichiers des pages matière, 178 sont déjà dans le RECAP ; les 41 restants, s'ils ne sont dans aucun tableur, s'affichent comme « Autres stations CREPE » de la matière (filtre matière de l'onglet SDD), sans rapprochement flou par nom.

**Onglet SDD** : liste filtrable (matière, famille, statut) + recherche. Ligne : pastille couleur, n°, intitulé, matières, nb passages, nb d'entraînements par source. Détail : entraînements groupés CREPE / National médecins / National étudiants, fiches perso liées, boutons progression.

**Progression** : « +1 passage » (horodaté, annulable), difficulté facile/moyen/difficile = vert/orange/rouge, gris = jamais fait. *(Choix du concepteur)* La difficulté est **une valeur courante par SDD** (dernière note), pas par passage ; l'historique ne garde que les dates. Une SDD passée sans difficulté notée est traitée comme orange. Vue résumé : faites/total par matière et par famille, nb jamais faites.

**Agenda** : objectif N SDD/jour, date d'examen optionnelle. « Remplir automatiquement » planifie à partir d'aujourd'hui sans écraser les jours déjà remplis : jamais faites d'abord, puis rouges, puis orange (à priorité égale, ordre du n°), puis les vertes, la plus anciennement passée d'abord. *(Choix du concepteur)* Quand toutes ont été placées, un nouveau tour recommence dans le même ordre ; si une date d'examen est fixée, rien n'est planifié au-delà. Déplacer/retirer à la main. Cocher une SDD planifiée = +1 passage.

**Fiches** : titre, matière, texte (mise en forme légère), liens, fichiers joints (PDF, images), SDD rattachées (0..n). Fichiers stockés dans IndexedDB.

**Gestes** : 36 vidéos ICAP, case « vu » + date.

**Annales CCB** : 35 stations groupées par concours blanc (parsing du nom « CCB1 24-25 Station 2 »).

**Stockage** : état dans `localStorage` (progression, agenda, gestes, fiches sans fichiers), fichiers joints dans IndexedDB. **Sauvegarder** exporte un JSON unique (fichiers en base64) ; **Restaurer** le réimporte (remplacement complet, après confirmation).

## Laissé au constructeur
- Mise en page, styles, composants, mise en forme exacte du texte des fiches.
- Stratégie de déduplication des liens identiques entre sources.
- Comportement de l'agenda sur les jours passés non cochés (garder l'historique, ne pas replanifier automatiquement).
