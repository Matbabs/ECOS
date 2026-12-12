# Constantes — révisions ECOS

Toutes les ressources ECOS au même endroit : les 356 SDD par matière et par famille avec leurs entraînements (Tutorat CREPE, banques nationales validées médecins et étudiants), le suivi de progression, l'agenda, les fiches perso, les gestes ICAP et les annales CCB.

## Utiliser le site

Double-cliquer sur `site/index.html` (ou l'ouvrir dans Chrome). Rien à installer, pas de compte.

- **SDD** : filtrer par matière, famille ou statut ; cliquer une SDD pour voir ses entraînements, compter un passage (+1) et noter la difficulté (vert facile, orange moyen, rouge difficile ; gris = jamais faite).
- **Agenda** : choisir le nombre de SDD par jour (et la date d'examen si on veut), puis « Recharger selon ma progression » (vide l'agenda à partir d'aujourd'hui et le remplit par priorité : jamais faites, rouges, orange, puis vertes les plus anciennes), « Remplir les jours vides » (ne touche pas aux jours déjà prévus) ou « Vider l'agenda ». Le passé et les SDD cochées sont toujours gardés. Cocher une SDD du jour compte un passage.
- **Progression** : avancement par famille et par matière.
- **Fiches** : ses propres fiches, avec texte, liens et fichiers joints (PDF, photos), rattachées à des SDD.
- **Gestes** : les 36 vidéos ICAP, à cocher une fois vues.
- **Annales CCB** : les stations des concours blancs de Rennes.

### ⚠️ Sauvegarder régulièrement

Tout est enregistré **dans le navigateur, sur cet ordinateur**. Vider les données de navigation efface la progression. Le bouton **Sauvegarder** télécharge un fichier `ecos-sauvegarde-AAAA-MM-JJ.json` (fichiers joints compris) ; **Restaurer** le recharge. Le faire aussi avant de changer d'ordinateur ou d'adresse du site.

## Mettre à jour les données

Les données sont dans `site/data.js`, généré par :

```bash
python3 tools/build_data.py
```

Il relit `data/sources/tableau-perso.xlsx`, `data/sources/crepe-export.json`, les tableurs publics (nationaux, récap et tableaux par matière du CREPE) et la page ICAP. Python 3 suffit, sans dépendance.

Si le site du Tutorat CREPE change (nouvelles pages ou stations) : ouvrir la page « Banque locale d'ECOS » dans Chrome **connecté au compte qui y a accès** (l'adresse doit contenir `authuser=…`), F12 → Console, coller le contenu de `tools/crepe-export.js`, Entrée. Copier le fichier téléchargé dans `data/sources/crepe-export.json`, puis relancer le script.

## Mise en ligne

Possible tel quel (site statique), mais **uniquement derrière un accès protégé** (mot de passe, accès réservé) : les liens CREPE sont du contenu interne au tutorat. Après une mise en ligne, utiliser Sauvegarder / Restaurer pour retrouver ses données à la nouvelle adresse.

## Développement

```bash
python3 -m unittest tests.test_build   # script de données
node --test tests/*.test.js            # logique du site
```
