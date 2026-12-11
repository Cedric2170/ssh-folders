# Changelog

## 0.4.0

- Segment **Actions** dans la barre latérale : scanner un dossier local ou SSH et ajouter ses sous-dossiers immédiats ; mettre au propre `ssh-folders.json`.
- Scripts locaux (`defaults.HostScripts`) à l’ouverture et à la fermeture d’une session Remote-SSH.
- Nom d’hôte affiché distinct de l’alias SSH, via `Source`.
- Le scan distant lance le warmup SSH s’il est actif pour cet hôte, puis réessaie une fois si la connexion échoue.
- Filtres de couleur : un dossier peut être ciblé par son libellé.

## 0.3.2

- Clic hôte (fenêtre actuelle / nouvelle) : ouverture du chemin `defaults.DefaultHostFolder`, surcharge par `folders.<alias>.DefaultHostFolder`.
- Warmup SSH optionnel avant Remote-SSH (`ConnectWarmup`, `HostConnectWarmup`, tentatives et délai).
- Scripts locaux à l’ouverture et à la fermeture d’une session Remote-SSH (`defaults.HostScripts`).
- Favoris hôtes : teinte `FavoriteHostIconColor` ; `RepeatFavoriteHostsInList` pour afficher ou non les favoris aussi dans la liste triée.
- Schéma JSON : infobulles bilingues (FR puis EN) sur `ssh-folders.json`.
- Docs : `docs/hostScripts.{fr,en}.md`.

## 0.3.1

- Favoris : `FavoriteHosts` et `favorite` sur les dossiers (en tête, toujours visibles dans les listes).
- Multi-langue : anglais, français, allemand, espagnol, italien (`package.nls` + `vscode.l10n`).
- Couleurs d’icônes : palette 20 couleurs, `HostIconColors`, `IconColorFilters` (hôte / chemin).
- Archives : `ArchiveParents` (`_old` / `old`) — grisées, en fin de liste, sous-projets imbriqués et dépliables.
- Ajout `+` : chemin proposé via `DefaultFolder` / dossier ouvert ; création du chemin absent (`mkdir -p`, parents inclus), y compris à l’ouverture.
- `VirtualHostPosition` : placement des groupes locaux vs hôtes SSH.
- Docs : `docs/configuration.{fr,en}.md`, `docs/icon-colors.{fr,en}.md` ; exemples génériques `demo-*` / `work-*`.

## 0.3.0

- Dossiers locaux du poste de base via `local[]` et `VirtualHost` (serveurs virtuels, ouverture `file://`).
- Ajout d'un dossier local : parcours navigable à partir de `~/`.
- Masquage d'hôtes : `defaults.HiddenHosts` (ex. `gitlab*`).
- Fin de liste : `defaults.LastFolder` (ex. `Projects`, `_old`).
- Regroupement A-Z désactivable : `defaults.GroupSameName`.
- Tri alphabétique : `defaults.SortAlphabetical` (vrai par défaut).
- Couleur de l'entrée active : thème `sshFolders.activeForeground` (réglage via `workbench.colorCustomizations`, pas via le JSON des favoris).
- Clés `defaults` manquantes ajoutées au JSON au chargement.

## 0.2.6

- Correction du chargement SSH et de l'erreur API `resolvers` (bouton + en haut inclus).
- Correction des chemins auxquels il manquait le segment `projects` à l'ajout.
- Coloration de la connexion et du dossier actifs.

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
