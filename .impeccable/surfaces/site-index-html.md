---
version: 1
slug: "site-index-html"
primary_target: "site/index.html"
related_targets: []
---

# Surface brief — site ECOS (Pancarte)

Scope: toutes les vues de `site/` (Aujourd'hui, SDD, détail SDD, Agenda, Progression, Fiches, Gestes, Annales CCB). Mode : Operate. Ordinateur portable, souris, Chrome, hors ligne en `file://`.
Audience/tâche : une étudiante qui révise les ECOS ; le matin elle voit son plan, pendant l'entraînement elle ouvre une SDD et compte un passage, le soir elle fait le bilan et écrit des fiches.
Contraintes : pas de police réseau obligatoire, pas de dépendance, code difficulté vert/orange/rouge/gris conservé et jamais porté par la seule couleur.
Choix utilisateur : direction « La Pancarte », traduite en rose (demande explicite).

## Direction contract
THESIS: Chaque SDD a sa courbe de passages, tracée comme une constante sur la feuille de surveillance ; refuse le tableau de bord à cartes de statistiques génériques.
OWN-WORLD: Rail framboise profond (#5B1340) à icônes au trait, sol rosé très pâle, grille de pancarte en filets d'un pixel rose poudré, encre « stylo » prune-fuchsia pour les passages, encre réservée au plan du jour ; difficulté vert/orange/rouge en pastilles + libellé ; chiffres tabulaires, n° de SDD en grand comme index.
STORY: Elle ouvre sur « Aujourd'hui », voit ce qu'elle doit faire et ce qu'elle a fait ; la pancarte lui montre son rythme ; chaque SDD est à un clic avec ses stations et le +1.
FIRST VIEWPORT: Rail gauche 232px (marque Pancarte, 7 entrées avec icônes, sauvegarde en pied). Zone principale : date en titre, 4 indicateurs, puis à gauche le plan du jour (cases, grand n°, intitulé, matières, pastille), à droite la pancarte 14 jours (lignes = SDD récentes, colonnes = jours, passages en points reliés).
FORM: Pancarte (feuille de surveillance infirmière), candidat 6 de la liste ; seed:da98bcfa6118bcfe. Raises : n° de SDD index principal ; filets 1px trois encres ; encre réservée au jour ; SDD active levée en mode entraînement ; colonnes fixes de l'agenda.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
