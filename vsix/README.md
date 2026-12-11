# SSH - Folders

Journal **interne** de chaque build empaqueté (y compris les tests locaux `x.y.z-1`).
`npm run package` ajoute la section de la version courante si elle n'existe pas encore (souvent à partir des messages de commit).
Une section déjà présente n'est pas réécrite.

**Ne jamais** recopier ce journal dans `README.md` ou `CHANGELOG.md` : ces fichiers sont publics (Marketplace). Le résumé utilisateur se rédige à la main dans `CHANGELOG.md` ; `npm run package` ne fait que recopier cette section vers **What's New** du README.

Le journal complet est versionné sur **`dev`**. Sur **`main`**, `npm run package` le recharge depuis **`dev`** si le fichier local est absent ou tronqué.

<!-- rev:fb487531249063669b1ecfe066d919e48da111c9 -->

## 0.4.0

- feat: mise au propre du JSON et version 0.4.0
- feat: segment Actions avec scan des sous-dossiers
- feat: libellé d'hôte distinct de l'alias SSH via Source
- fix: hôte distant hors ligne, ping avant warmup, filtres couleur par label
- fix: release main via worktree sans toucher au clone dev
- fix: préserver vsix/README.md depuis dev au package sur main
- fix: verify main arbre VSIX sans src/test; skill alignée
- feat: publication package depuis main (prepublish sans src)
- fix: bloquer package/publish hors branche dev
- todo
- fix: ne pas versionner out/*.map sur main
- fix: exclure todo*.md du VSIX
- chore: release 0.3.2 (docs, release:check, arbre main Marketplace)


## 0.3.2

- tests
- fix: ordre warmup et ouverture DefaultHostFolder au clic hôte
- docs: document ConnectWarmup dans README et exemple JSON
- feat: dossier à la connexion hôte et warmup SSH optionnel
- feat: scripts locaux à la connexion/déconnexion Remote-SSH (HostScripts)
- docs(schema): infobulles bilingues FR/EN sur ssh-folders.json
- feat: favoris hôtes — couleur dédiée et option de doublon en liste


## 0.3.1

- fix: release:main ignore les fichiers non suivis pour le contrôle propre
- fix: release:main via read-tree (plus de merge --squash)
- fix: squash release:main avec historiques main/dev non liés
- docs: capture README avec couleurs d’icônes
- chore: préparer la release 0.3.1
- fix: créer les dossiers absents avec mkdir -p (local et Remote-SSH)
- docs: *Ftp* sur chemin dossier via IconColorFilters, pas HostIconColors
- fix: HostIconColors une passe, priorité par ordre des clés
- fix: HostIconColors avec motifs * et ? sur l'alias
- todolist
- feat: proposer la création du dossier absent au +
- test: palette icônes, création dossier et suggestedRemoteAddPath
- feat: palette icônes (20 couleurs, HostIconColors, filtres)
- docs: références configuration et couleurs (fr/en)
- Languages AI de, es, it
- Multilanguage en,fr
- Favoris (host et folderes)
- Chemin par défaut lors de l'ajout d'un dossier de projet
- Gestion dossiers _old
- Automatisme publication
- Correctifs avant publication
- Auto Tests
- Couleur de theme
- Dossiers locaux
- Parameters on jason only
- feat: option GroupSameName pour le regroupement A-Z.
- feat: HiddenHosts, LastFolder et mode dev via marqueur.
- liste par ordre alphabétique


## 0.3.0

- Dossiers locaux du poste de base via `local[]` et `VirtualHost` (serveurs virtuels, ouverture `file://`).
- Ajout d'un dossier local : parcours navigable à partir de `~/`.
- Masquage d'hôtes : `defaults.HiddenHosts` (ex. `gitlab*`).
- Fin de liste : `defaults.LastFolder` (ex. `Projects`, `_old`).
- Regroupement A-Z désactivable : `defaults.GroupSameName`.
- Tri alphabétique : `defaults.SortAlphabetical` (vrai par défaut).
- Couleur de l'entrée active : thème `sshFolders.activeForeground` (réglage via `workbench.colorCustomizations`, pas via le JSON des favoris).
- Clés `defaults` manquantes ajoutées au JSON au chargement.

## 0.2.6-1

- Coloration de l'entrée active via le thème (`sshFolders.activeForeground`), sans icônes SVG.
- Lecture de l'autorité Remote-SSH même si elle est encodée ou préfixée.
- Tri alphabétique des hôtes et des dossiers (`defaults.SortAlphabetical`, vrai par défaut). Les derniers accès restent triés par date.
- Les clés de `defaults` qui ont une valeur par défaut sont ajoutées au JSON si elles manquent.
- Masquage d'hôtes SSH via `defaults.HiddenHosts` (ex. `gitlab*`).
- Regroupement A-Z désactivable via `defaults.GroupSameName` (vrai par défaut).

## 0.2.6

- Correction du chargement SSH et de l'erreur API `resolvers` (bouton + en haut inclus).
- Correction des chemins auxquels il manquait le segment `projects` à l'ajout.
- Coloration de la connexion et du dossier actifs.


## 0.2.5-1

- sans le choix des couleurs
- Retour vers la couleur automatique du theme sans le choix personnalisé
- ssh color active connexion
- mode dev for debug
- Exemple files and readme


## 0.2.4

- Dépôt GitHub, page d'accueil et suivi des bugs renseignés pour le Marketplace et Open VSX.

## 0.2.3

- Si le VSIX installé et une session F5 sont dans la même fenêtre, une seule copie enregistre la vue et les commandes.
- README raccourci.

## 0.2.2

- Éditeur public `cedric217`.
- Retour à l'arbre natif dans la barre d'activité. La vue web de l'Explorateur est retirée.
- README en français et en anglais.
- Icône et licence mises à jour.

## 0.2.1

- L'icône revient dans la barre d'activité.

## 0.2.0

- La vue est placée dans la barre Explorateur.
- Indicateur "Chargement..." tant que la liste des hôtes n'est pas lue.

## 0.1.6

- À l'ouverture, la vue se place sur la première entrée pour afficher l'arbre tout de suite.

## 0.1.5

- Le schéma JSON est copié à côté de `ssh-folders.json`.
- `defaults.RecentLimit` règle le nombre de derniers accès (1 à 100, 20 par défaut).
- Un bouton retire une entrée de l'historique sans supprimer le favori.
- L'ajout d'un dossier présélectionne l'hôte, préremplit le chemin et propose le libellé à partir de `DefaultFolder`.

## 0.1.4

- `defaults.DefaultFolder` : un clic sur l'hôte ouvre ce chemin au lieu d'une fenêtre distante vide.

## 0.1.3

- Vue Derniers accès : les dernières connexions, hôte ou dossier.
- Le bouton en haut de la vue cycle entre par hôte, A-Z et derniers accès.
- Nouvelle icône.

## 0.1.2

- Vue Dossiers A-Z : tri alphabétique, majuscule en début de mot, regroupement des noms d'une même famille.

## 0.1.1

- Les alias SSH sont comparés sans tenir compte de la casse.
- La connexion utilise l'alias tel qu'il est écrit dans le fichier SSH config.
- Un échec d'ouverture affiche un message d'erreur.

## 0.1.0

- Première version.
- Hôtes lus depuis le fichier SSH config, dossiers favoris dans `~/.ssh/extensions/ssh-folders.json`.
- Ajouter, renommer et supprimer un dossier.
- Ouvrir dans la fenêtre courante ou dans une nouvelle fenêtre.
- Vues par hôte et par dossier, dans la barre d'activité.
