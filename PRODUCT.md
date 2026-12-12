# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Une étudiante en médecine (Rennes) qui prépare les ECOS. Elle n'a pas construit le site et doit pouvoir s'en servir sans explication. Elle l'utilise sur **un ordinateur portable** (souris/trackpad, Chrome), à trois moments : le matin pour voir son plan du jour, pendant un entraînement pour ouvrir vite une SDD et compter un passage, et le soir pour faire le bilan, ajuster l'agenda et écrire des fiches.

## Product Purpose

Regrouper en un seul endroit toutes les ressources de préparation aux ECOS (356 SDD, stations du Tutorat CREPE, banques nationales validées médecins et étudiants, vidéos de gestes ICAP, annales CCB Rennes) et suivre le travail : passages, difficulté, planning quotidien, fiches perso. Réussi quand elle n'a plus à jongler entre tableurs, site Google et Drive.

## Positioning

Un outil personnel construit autour de son propre tableur (familles, matières) et des ressources de son tutorat local, croisées par numéro de SDD. Pas une plateforme : un poste de travail privé.

## Operating Context

- Site statique ouvert en `file://` dans Chrome, un seul appareil, aucun compte.
- Les entraînements s'ouvrent dans Google Drive (nouvel onglet) avec son compte.
- Données : `site/data.js` généré par `tools/build_data.py` ; état dans localStorage, fichiers joints dans IndexedDB ; Sauvegarder / Restaurer en JSON.

## Capabilities and Constraints

- Onglets : SDD (liste filtrable + détail), Agenda, Progression, Fiches, Gestes, Annales CCB.
- Vocabulaire : SDD (situation de départ), famille (Situations cliniques, Prise en charge, Données paracliniques, Prévention, Situations diverses), matière, passage, station.
- Difficulté : facile / moyen / difficile, jamais fait — codée en couleur (vert / orange / rouge / gris), à conserver comme code.
- Pas de build, pas de dépendance, pas de modules ES (bloqués en `file://`) ; pas de police ou ressource réseau obligatoire (doit marcher hors ligne).
- Mise en ligne future possible uniquement derrière un accès protégé.

## Brand Commitments

Nom : **Constantes** (les constantes relevées chaque jour sur la pancarte : la régularité des révisions) ; le graphique des 14 derniers jours garde le nom de « pancarte ». Noms précédents : « ECOS », « Pancarte », « Rosette ».

## Evidence on Hand

Données réelles dans `site/data.js` (356 SDD, 287 liens CREPE, 88 + 133 nationaux, 36 gestes, 35 stations CCB). Aucun témoignage ni chiffre d'usage.

## Product Principles

1. Le prochain geste utile est toujours à un clic : aujourd'hui, la SDD en cours, le +1.
2. La couleur de difficulté est une information, jamais une décoration.
3. Rien ne se perd : brouillons, progression et fichiers sont protégés.
4. Dense mais calme : beaucoup de données, lues d'un coup d'œil, sans bruit.

## Accessibility & Inclusion

Pas d'exigence spécifique déclarée ; viser WCAG AA (contraste, focus clavier) et ne jamais coder la difficulté par la seule couleur.
