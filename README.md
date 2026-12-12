<p align="center"><img src="docs/readme/hero.svg" alt="Constantes : le poste de révision ECOS, avec la pancarte des 14 derniers jours" width="100%"></p>

<p align="center">
  <b>356 SDD</b> · leurs stations CREPE et nationales · agenda · progression · fiches · gestes ICAP · annales CCB<br>
  <sub>Site statique, hors ligne, sans compte. On double-clique, on révise.</sub>
</p>

---

## Pourquoi « Constantes »

Sur une pancarte de patient, on relève les constantes chaque jour et c'est la courbe qui parle. Ici, on relève les passages sur chaque situation de départ (SDD) : un point par passage, reliés à l'encre, avec la difficulté ressentie. En un coup d'œil, on voit ce qui tient, ce qui décroche et ce qui n'a jamais été vu.

<p align="center"><img src="docs/readme/journee.svg" alt="Une journée : le matin Aujourd'hui, pendant l'entraînement Les 356 SDD, le soir Progression et Agenda" width="100%"></p>

## Démarrer

```text
site/index.html   ← double-cliquer (Chrome conseillé)
```

Rien à installer, aucun compte, aucun serveur.

| Vue | Ce qu'on y fait |
|---|---|
| **Aujourd'hui** | Le plan du jour à cocher (chaque case cochée compte un passage), la pancarte des 14 derniers jours, les SDD rouges à reprendre. |
| **Les 356 SDD** | Filtrer par matière, famille ou statut ; ouvrir une SDD pour ses entraînements (Tutorat CREPE, banques nationales validées médecins et étudiants), compter un passage, noter la difficulté. |
| **Agenda** | Choisir le nombre de SDD par jour et la date d'examen, puis recharger selon la progression, remplir les jours vides ou vider. |
| **Progression** | L'avancement par famille et par matière ; un clic sur une matière filtre la liste. |
| **Mes fiches** | Ses propres fiches (texte, liens, PDF, photos), rattachées à des SDD et classées par matière. |
| **Gestes** | Les 36 vidéos ICAP, à cocher une fois vues. |
| **Annales CCB** | Les stations des concours blancs de Rennes. |

### Au clavier

| Touche | Effet |
|---|---|
| <kbd>/</kbd> | Aller à une SDD : taper son numéro ou un mot |
| <kbd>↑</kbd> <kbd>↓</kbd> | Changer de SDD dans la liste |
| <kbd>+</kbd> | Compter un passage sur la SDD ouverte |
| <kbd>Échap</kbd> | Effacer la recherche |

## L'agenda qui se recharge tout seul

<p align="center"><img src="docs/readme/priorite.svg" alt="Ordre de priorité : jamais faites, difficiles, moyennes, faciles les plus anciennes" width="100%"></p>

« Remplir les jours vides » applique le même ordre sans toucher aux jours déjà prévus. « Vider l'agenda » retire tout ce qui n'est pas coché à partir d'aujourd'hui.

## Sauvegarder

> [!IMPORTANT]
> Tout est enregistré **dans le navigateur, sur cet ordinateur**. Vider les données de navigation efface la progression.
> **Sauvegarder** télécharge `ecos-sauvegarde-AAAA-MM-JJ.json` (fichiers joints compris) ; **Restaurer** le recharge.
> Le rail affiche la date de la dernière sauvegarde et passe en alerte au bout de 7 jours.

## D'où viennent les données

<p align="center"><img src="docs/readme/donnees.svg" alt="Cinq sources croisées par numéro de SDD par build_data.py, vers le site statique" width="100%"></p>

`site/data.js` est généré, on ne l'édite pas à la main :

```bash
python3 -m tools.build_data
```

Le script relit `data/sources/tableau-perso.xlsx`, `data/sources/crepe-export.json`, les tableurs publics (nationaux, récap et tableaux par matière du CREPE) et la page ICAP. Python 3 suffit, sans dépendance.

<details>
<summary>Mettre à jour l'export du Tutorat CREPE</summary>

1. Ouvrir la page « Banque locale d'ECOS » dans Chrome, **connecté au compte qui y a accès** (l'adresse doit contenir `authuser=…`).
2. F12 → Console, coller le contenu de `tools/crepe-export.js`, Entrée.
3. Copier le fichier téléchargé dans `data/sources/crepe-export.json`, puis relancer le script.
</details>

## Mise en ligne

> [!WARNING]
> Possible tel quel (site statique), mais **uniquement derrière un accès protégé** : les liens CREPE sont du contenu interne au tutorat. Après une mise en ligne, Sauvegarder puis Restaurer pour retrouver ses données à la nouvelle adresse.

## Direction artistique

<p align="center"><img src="docs/readme/palette.svg" alt="Palette : rail framboise, encre stylo, encre du jour, sol rosé, facile, moyen, difficile, jamais faite" width="100%"></p>

Une feuille de surveillance, en rose : un rail framboise profond, une encre stylo pour tout ce qui est fait, une encre du jour réservée à aujourd'hui, et un code de difficulté toujours accompagné de son libellé. Une seule police, Atkinson Hyperlegible, auto-hébergée. Une touche de léopard ton sur ton (rosettes générées par `tools/leopard.py`), au bord de l'interface, jamais derrière une donnée.

Le détail est dans [`DESIGN.md`](DESIGN.md), le produit dans [`PRODUCT.md`](PRODUCT.md).

## Développement

```text
site/         index.html · style.css · app.js (vues) · logic.js (règles, testées) · store.js · data.js (généré)
tools/        build_data.py · crepe-export.js · leopard.py
tests/        test_build.py · logic.test.js
docs/readme/  build.py → les schémas de ce README
```

```bash
python3 -m unittest tests.test_build   # script de données
node --test tests/*.test.js            # logique du site
python3 docs/readme/build.py           # régénérer les schémas du README
```
