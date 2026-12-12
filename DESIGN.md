---
name: Constantes
description: Poste de révision ECOS privé, tracé comme une feuille de surveillance, en rose.
colors:
  rail: "#5B1340"
  rail-2: "#7A1A55"
  rail-ink: "#F6D9E7"
  rail-dim: "#D9A9C2"
  ground: "#FBF4F7"
  paper: "#FFFFFF"
  grid: "#F1DCE6"
  line: "#EAD3DE"
  line-strong: "#DDBACB"
  ink: "#261521"
  muted: "#6E5664"
  pen: "#A3175F"
  pen-dark: "#8A0F4F"
  pen-soft: "#F7E3ED"
  day: "#E2367E"
  day-ink: "#B51C5A"
  day-soft: "#FDEEF5"
  facile: "#23874F"
  moyen: "#C26A08"
  moyen-on: "#A35705"
  difficile: "#C42121"
  jamais: "#CDBDC6"
  placeholder: "#8E7584"
  selection: "#F4C2DA"
  past: "#FCF8FA"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 700
    lineHeight: 0.9
    fontFeature: "tnum"
  headline:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title-sm:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
  body:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  body-reading:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  caption:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.1
    fontFeature: "tnum"
  index-lg:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
  counter:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 700
  metric:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
  headline-sm:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
  brand:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
  index-sm:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
  body-sm:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  micro:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
rounded:
  focus: "4px"
  key: "5px"
  tool: "6px"
  control: "8px"
  panel: "10px"
  pill: "99px"
  mark: "50%"
spacing:
  row: "8px"
  gap: "16px"
  pad: "18px"
  rail: "240px"
  agenda-side: "280px"
components:
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 13px"
  button-primary:
    backgroundColor: "{colors.pen}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "8px 13px"
  button-primary-hover:
    backgroundColor: "{colors.pen-dark}"
    textColor: "{colors.paper}"
  button-icon:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "6px"
  button-icon-hover:
    backgroundColor: "{colors.pen-soft}"
    textColor: "{colors.pen}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
  rail-jump:
    backgroundColor: "{colors.rail-2}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "9px 34px 9px 36px"
  nav-item:
    textColor: "{colors.rail-ink}"
    rounded: "{rounded.control}"
    padding: "9px 12px"
  nav-item-hover:
    backgroundColor: "{colors.rail-2}"
  nav-item-active:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.rail}"
  chip:
    backgroundColor: "{colors.pen-soft}"
    textColor: "{colors.pen}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
  list-row-selected:
    backgroundColor: "{colors.rail}"
    textColor: "{colors.paper}"
  plan-row-next:
    backgroundColor: "{colors.pen-soft}"
  difficulty-dot:
    size: "11px"
    rounded: "{rounded.mark}"
---

# Design System: Constantes

## Overview

**Creative North Star: "La Pancarte"**

Le site est une feuille de surveillance infirmière tenue au stylo. Chaque SDD est une ligne, chaque jour une colonne, chaque passage un point d'encre ; les points se relient comme une constante qu'on suit. Le système refuse le tableau de bord à cartes de statistiques : l'information vit dans des grilles fines, des listes denses et des grands numéros d'index, pas dans des tuiles décoratives.

Le monde est rose de bout en bout : un rail framboise profond tient la navigation, un sol rosé très pâle porte des feuilles blanches, une grille de filets d'un pixel rose poudré structure les données, et une encre prune-fuchsia écrit les passages. Une seconde encre, plus vive, est réservée au jour présent. Le vert, l'orange et le rouge n'existent que pour la difficulté, toujours accompagnés d'un libellé.

C'est un outil de travail, dense mais calme. Les vues de travail occupent tout l'écran avec des volets qui défilent chacun de leur côté ; le clavier (`/`, `↑` `↓`, `+`) permet d'enchaîner sans la souris.

**Key Characteristics:**
- Grille de pancarte : 14 colonnes-jours, filets de 1px, points reliés par une polyligne d'encre.
- Le numéro de SDD comme index principal, gras, tabulaire, à l'encre.
- Trois encres : stylo (passages), jour (aujourd'hui), difficulté (vert/orange/rouge/gris).
- Rail framboise sombre à icônes au trait ; feuilles blanches sur sol rosé.
- Une seule famille, Atkinson Hyperlegible, en 400 et 700.

## Colors

Une gamme monochrome rose-prune, ponctuée par deux encres et un code de difficulté strictement fonctionnel.

### Primary
- **Encre stylo** (pen): les passages (points et polyligne de la pancarte), les numéros de SDD, les chiffres de la bande d'état, les liens, le bouton principal, l'anneau de focus.
- **Encre stylo appuyée** (pen-dark): survol du bouton principal uniquement.
- **Lavis stylo** (pen-soft): survol des lignes de liste, ligne « suivante » du plan du jour, puces, halo de focus des champs.

### Secondary
- **Encre du jour** (day): la colonne d'aujourd'hui (en-tête de pancarte, carte du jour de l'agenda), la marque en pointillés « prévue aujourd'hui », le compte à rebours de l'examen, le contour du champ de saut au focus.
- **Lavis du jour** (day-soft): fond de la colonne d'aujourd'hui dans la grille.

### Tertiary (code de difficulté)
- **Vert facile** (facile), **Orange moyen** (moyen), **Rouge difficile** (difficile), **Gris jamais fait** (jamais): pastilles de 11px, barres de progression, segment actif du sélecteur de difficulté. Le rouge sert aussi au texte d'erreur et aux boutons destructifs.

### Neutral
- **Framboise profond** (rail): fond du rail ; aussi fond de la ligne sélectionnée dans les listes SDD et Fiches.
- **Framboise moyen** (rail-2): survol dans le rail, champ de saut au repos, séparateurs du rail.
- **Rose de rail** (rail-ink) et **Rose éteint** (rail-dim): texte du rail, puis texte secondaire et placeholder du rail.
- **Sol rosé** (ground): fond de page.
- **Papier** (paper): feuilles, volets, champs, boutons.
- **Filet de grille** (grid): lignes de la pancarte et séparateurs entre lignes de liste.
- **Filet** (line) et **Filet appuyé** (line-strong): bordures de feuilles et d'en-têtes ; bordures de champs, boutons et touches.
- **Encre** (ink): texte courant. **Gris prune** (muted): métadonnées, comptes, n° des items faits.

### Named Rules
**The Three Inks Rule.** Il n'y a que trois encres : le stylo pour ce qui a été fait, le jour pour aujourd'hui, la difficulté pour le niveau. Une nouvelle couleur doit entrer dans l'un de ces rôles ou ne pas entrer.

**The Label-With-Dot Rule.** Une couleur de difficulté n'apparaît jamais seule : pastille + libellé (« moyen », « jamais faite »), ou segment avec son mot.

**The Reserved Day Rule.** L'encre du jour ne marque que la date présente et ce qui est prévu pour elle ; elle ne sert ni d'accent général ni de décoration.

## Typography

**Display Font:** Atkinson Hyperlegible (avec system-ui, sans-serif)
**Body Font:** Atkinson Hyperlegible
**Label/Mono Font:** la même, chiffres tabulaires

**Character:** Une seule famille pensée pour la lisibilité, embarquée localement (OFL, `site/fonts/`) pour fonctionner hors ligne. La hiérarchie vient de la taille, de la graisse 700 et de l'encre, jamais d'une deuxième police.

### Hierarchy
- **Display** (700, 52px, 0.9): le grand n° de SDD en tête du détail (40px sous 760px).
- **Headline** (700, 28px, 1.15): titre de page (la date sur Aujourd'hui) ; 22px en tête de volet, 24px sur mobile.
- **Title** (700, 26px, 1.2): intitulé de SDD et titre de fiche dans le volet de détail.
- **Title-sm** (700, 16px): titres de feuille et de section.
- **Body** (400, 15px, 1.45): texte d'interface.
- **Body-reading** (400, 16px, 1.55, 72ch max): contenu des fiches.
- **Label** (400, 13px): métadonnées, légendes, libellés de pancarte et d'agenda.
- **Caption** (12px, tabulaire): jours de la pancarte, sous-lignes de liste.
- Index de liste : n° en 700 à 18px (liste SDD) ou 26px (plan du jour) ; chiffres d'état en 24px.

### Named Rules
**The Tabular Index Rule.** Tout nombre qui se compare (n° de SDD, comptes, jours, compte à rebours) est en chiffres tabulaires ; le n° de SDD est gras et à l'encre stylo.

## Layout

Grille d'application : rail fixe de 240px à gauche, zone principale fluide (marge `clamp(20px, 2.4vw, 40px)`).

- **Large (> 1100px)** : les vues de travail (SDD, Fiches, Agenda) passent en plein écran (`main.fill`, hauteur 100vh) avec des volets qui défilent indépendamment. SDD et Fiches : liste à gauche (`minmax(400px, 36%)`) et détail à droite. Agenda : colonne de réglages de 280px puis 7 colonnes-jours fixes. Aujourd'hui et Progression : deux colonnes 1fr / 2fr qui défilent avec la page.
- **≤ 1100px** : retour au défilement de page ; liste puis détail, avec lien de retour ; l'agenda passe à 4 colonnes ; les raccourcis clavier sont masqués.
- **≤ 760px** : le rail devient un bandeau en tête ; agenda en 2 colonnes, bande d'état en 2×2, filtres empilés.

Rythme : 16px entre feuilles (gap), 18px de marge interne de feuille (pad), 8px entre contrôles d'une rangée. Lignes de liste à 8px vertical, lignes de pancarte à 38px minimum.

## Elevation & Depth

Presque plat. Les feuilles et volets posent sur le sol rosé avec une ombre diffuse teintée framboise, très faible ; la profondeur vient surtout du contraste papier / sol et des filets. Aucune autre élévation.

### Shadow Vocabulary
- **Feuille** (`box-shadow: 0 1px 2px rgba(91, 19, 64, .06), 0 4px 14px rgba(91, 19, 64, .06)`): feuilles, volets, barre d'outils flottante d'un item d'agenda.
- **Anneau du jour** (`box-shadow: 0 0 0 1px var(--day)`): doublement de la bordure de la carte d'aujourd'hui dans l'agenda.
- **Détourage de point** (`box-shadow: 0 0 0 3px #fff`): sépare un point de passage de la polyligne qui le traverse.

### Named Rules
**The Sheet-On-Ground Rule.** Une seule ombre, celle de la feuille. Les états (survol, sélection) se marquent par un lavis ou un fond plein, jamais par une ombre supplémentaire.

## Shapes

Coins doux et constants : 10px pour les feuilles, volets, cartes de jour et items de checklist ; 8px pour boutons, champs, items de navigation et sélecteurs ; 5px pour les touches clavier ; pilule pour les puces et barres de progression ; cercles de 11px pour les pastilles et points de passage. Les filets sont toujours de 1px. La marque « prévue aujourd'hui » est un cercle en pointillés de 2px à l'encre du jour. Icônes : sprite SVG inline au trait (18px, trait 1.8, extrémités arrondies).

## Components

### Buttons
- **Shape:** coins de 8px, bordure 1px filet appuyé, icône + libellé espacés de 7px.
- **Default:** papier, texte encre ; au survol la bordure passe à l'encre stylo.
- **Primary:** fond encre stylo, texte blanc en 700 ; survol en stylo appuyé. Peut porter sa touche (`+`) en kbd translucide.
- **Icon:** transparent, gris prune ; survol en lavis stylo et icône à l'encre.
- **Danger:** texte rouge difficile sur bouton par défaut.
- **Disabled:** opacité 0.45, bordure filet.

### Chips
- **Style:** pilule en lavis stylo, texte encre stylo 13px ; relie une fiche aux SDD (« SDD 4 · Douleur Abdo »).

### Cards / Containers
- **Corner Style:** 10px.
- **Background:** papier sur sol rosé.
- **Shadow Strategy:** ombre de feuille (voir Elevation).
- **Border:** filet 1px ; en-tête de feuille séparé par un filet, titre à gauche, compte tabulaire à droite.
- **Internal Padding:** 14px × 18px en tête, 10–14px × 18px en corps.

### Inputs / Fields
- **Style:** papier, filet appuyé, coins 8px, 8px × 10px ; recherche avec icône loupe à 10px du bord.
- **Focus:** bordure à l'encre stylo + contour 2px lavis stylo. Focus clavier global : contour 2px encre stylo, décalé de 2px.
- **Error:** texte rouge difficile sous le champ.

### Navigation
- **Rail:** fond framboise profond ; marque « Constantes » 20px 700 avec icône pouls ; champ « Aller à une SDD » (fond framboise moyen, devient blanc avec contour encre du jour au focus, touche `/` affichée) ; items à icône 18px, 9px × 12px.
- **States:** survol framboise moyen ; actif en pastille blanche, texte framboise, 700.
- **Pied:** ligne « Sauvegardé il y a … » en rose éteint 13px, qui passe en blanc 700 au-delà de 7 jours ou si jamais sauvegardé ; boutons Sauvegarder / Restaurer en contour framboise moyen.
- **Mobile (≤ 760px):** bandeau en tête, items en rangée qui passe à la ligne.

### Pancarte (signature)
Grille 14 jours : colonne libellé (n° stylo + intitulé), 14 colonnes-jours, colonne statut (pastille + libellé). Filets de grille 1px ; colonne du jour en lavis du jour avec en-tête « S 12 » à l'encre du jour. Chaque passage est un point stylo de 11px détouré de blanc, « ×2 » en exposant s'il y en a plusieurs ; les points d'une ligne sont reliés par une polyligne de 2px. Animation de tracé (0.9s) et d'apparition des points (0.35s) en `cubic-bezier(.16, 1, .3, 1)`, désactivée si `prefers-reduced-motion`. Le détail d'une SDD reprend la même grille pour sa seule courbe, dans un bandeau collant avec le compteur, le bouton « +1 passage » et le sélecteur de difficulté.

### Listes indexées
Lignes en grille (n° 46px, intitulé + sous-ligne, pastille, compte), séparées par des filets de grille ; survol en lavis stylo ; ligne sélectionnée en fond framboise plein, texte blanc, pastille cerclée de blanc. Pied de volet listant les raccourcis en kbd.

### Bande d'état
Une seule bande bordée, divisée en 4 cellules par des filets : chiffre 24px 700 à l'encre stylo suivi d'un libellé gris prune. Pas de cartes séparées.

### Sélecteur de difficulté
Segments accolés dans une bordure commune de 8px ; le segment actif prend la couleur de sa difficulté, texte blanc 700 et pastille cerclée de blanc.

### Carte de jour (agenda)
Feuille 10px, en-tête « sam. 12 » en 14px 700 ; aujourd'hui : bordure doublée à l'encre du jour ; jours passés sur fond légèrement grisé. Items en case à cocher + n° stylo + intitulé sur deux lignes ; outils de déplacement révélés au survol ou au focus.

### Léopard (signature personnelle)
Motif de rosettes modernes dessiné pour le site (`site/img/leopard-*.svg`, généré par `tools/leopard.py`, graine fixe) : arcs épais à bouts ronds autour d'un cœur plein, plus quelques petites taches, en tuile raccordable de 160px. Toujours ton sur ton, jamais en couleur propre :
- **rail** : rosettes framboise un cran plus claires que le rail, qui montent du pied (masque en dégradé, invisible derrière la navigation) ;
- **sélection** : la ligne ouverte d'une liste (SDD, fiche) porte la même étoffe que le rail ;
- **bandeau « Plan du jour bouclé »** : rosettes rose poudré qui apparaissent sur la droite, derrière un voile blanc ;
- **états vides** : icône rosette (`i-rosette`) en rose poudré.

**The Discreet Leopard Rule.** Le léopard reste au bord de l'interface et aux moments qui comptent ; jamais derrière une donnée, une pancarte, une couleur de difficulté ni un texte de lecture.

### Iconographie
Un seul jeu au trait (24px de grille, trait 1.8, bouts et angles ronds, `currentColor`), sprite inline dans `index.html`. Chaque titre de panneau et chaque indicateur de la bande d'état porte son icône : plan du jour (cases), pancarte (tracé), à reprendre (drapeau), familles (couches), matières (grille), entraînements (livre), fiches (feuille), annales (archive), gestes (caméra). Icônes de titre à l'encre stylo, icônes de la bande d'état en `muted`.

## Do's and Don'ts

### Do:
- **Do** tracer le temps comme une pancarte : jours en colonnes, passages en points reliés à l'encre stylo.
- **Do** mettre le n° de SDD en index, gras, tabulaire, encre stylo.
- **Do** accompagner chaque couleur de difficulté de son libellé.
- **Do** réserver l'encre du jour à la date présente et à ce qui est prévu pour elle.
- **Do** donner aux vues de travail larges des volets plein écran qui défilent indépendamment, et revenir à liste-puis-détail sous 1100px.
- **Do** marquer la sélection par un fond plein framboise et le survol par le lavis stylo.

### Don't:
- **Don't** construire des tableaux de bord en cartes de statistiques ; les indicateurs tiennent dans une seule bande à filets.
- **Don't** ajouter une deuxième famille de caractères ni une police chargée par le réseau.
- **Don't** utiliser le vert, l'orange ou le rouge hors du code de difficulté (seule exception : rouge pour erreur et suppression).
- **Don't** marquer l'état par un liseré latéral coloré ou par l'atténuation des lignes ; utiliser lavis, fond plein ou barré.
- **Don't** empiler des ombres : une seule ombre de feuille.
