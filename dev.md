# SSH - Folders

Extension Cursor / VS Code par Cédric Baertschi.

Affiche les hôtes de votre fichier SSH config et des dossiers distants favoris.
Remote-SSH se charge de la connexion.

Le fichier [README.md](README.md) est la page publique (Marketplace et Open VSX).
Ce document reste local : il est exclu du paquet.

## Installer dans Cursor

1. Dans le dossier du projet, construire le paquet :

   ~~~bash
   npm install
   npm run package
   ~~~

2. Installer le `.vsix` généré dans le dossier [`vsix/`](vsix/) (exemple :
   `vsix/ssh-folders-0.2.4.vsix`) :

   ~~~bash
   cursor --install-extension vsix/ssh-folders-0.2.4.vsix
   ~~~

   Ou dans Cursor : palette de commandes (`Cmd+Shift+P`) puis
   **Extensions: Install from VSIX...**

3. Recharger Cursor (`Developer: Reload Window`). L'icône **SSH - Folders**
   apparaît dans la barre d'activité, sans passer par F5.

Pour mettre à jour après un changement de code : `npm run package`, puis
réinstaller le nouveau fichier sous `vsix/`.

Les paquets `.vsix` (historique et futurs builds) restent dans `vsix/`, pas à
la racine du dépôt.

## Utilisation

Les hôtes viennent de `~/.ssh/config`. Un clic sur un dossier demande à
Remote-SSH d'ouvrir le chemin.

Les favoris sont dans `~/.ssh/extensions/ssh-folders.json`.
Le schéma JSON (`./remote-folders.schema.json`) est dans le même dossier :

~~~json
{
  "$schema": "./remote-folders.schema.json",
  "defaults": {
    "DefaultFolder": "/opt/docker/projects",
    "RecentLimit": 20
  },
  "folders": {
    "myserver": [
      { "label": "projet-api", "path": "/home/cedric/dev/api" },
      { "path": "/etc/nginx" }
    ]
  }
}
~~~

Le chemin doit être POSIX et absolu (`/...`). On peut aussi ajouter, renommer
ou supprimer un dossier depuis le menu de l'arbre.

`defaults.DefaultFolder` est la proposition de base du champ chemin lors de
l'ajout (`+`) : le chemin est prérempli mais entièrement éditable (aucun
forçage). Il sert aussi à suggérer le libellé. Un clic sur un hôte n'ouvre
pas ce chemin (sélecteur de dossier libre).

`defaults.RecentLimit` fixe le nombre d'entrées dans la vue **Derniers accès**
(20 par défaut, entre 1 et 100). L'historique lui-même n'est pas dans ce JSON :
il est stocké dans l'état global de l'extension Cursor / VS Code.

`defaults.SortAlphabetical` trie les hôtes SSH, les dossiers sous chaque hôte
et la liste des dossiers. Vrai par défaut. `false` conserve l'ordre du fichier
SSH config et du JSON. La vue **Derniers accès** reste triée par date.

`defaults.GroupSameName` regroupe dans la vue A-Z les dossiers d'une même
famille (`app-one` et `app-one-dev`). Vrai par défaut. `false` affiche chaque
dossier séparément.

`defaults.HiddenHosts` masque des alias Host dans l'arbre, les vues dossiers /
derniers accès, et le choix d'hôte du bouton +. Liste vide par défaut.
Correspondance sans casse ; `*` et `?` acceptés. Exemple :
`["hide*", "tmp-*"]`.

`defaults.FavoriteHosts` épingle des alias Host / VirtualHost en tête de la
vue par hôte (icône étoile). Liste vide par défaut. Bascule via le menu
contextuel ★ sur un hôte.

Sur une entrée de dossier (`folders[]` ou `local[]`), `"favorite": true`
l'épingle en tête sous l'hôte et dans un groupe **Favoris** en vue A-Z, tout
en le laissant aussi dans la liste normale. Même bascule via ★.

`defaults.LastFolder` place ces libellés en fin de liste (vue par hôte et
vue A-Z). Correspondance sans casse avec le `label`. Par défaut :
`["Projects", "_old"]`. L'ordre du tableau fixe l'ordre relatif en bas.

`defaults.ArchiveParents` marque comme archive/inactif les dossiers dont le
**parent immédiat** du chemin figure dans la liste (sans casse). Par défaut :
`["_old", "old"]`. Exemple : `/opt/docker/projects/_old/legacy-api`. Ces
entrées sont grisées (`disabledForeground`), placées après `LastFolder`, et
regroupées à part en vue A-Z (sans se mélanger aux dossiers actifs du même
nom).

Au chargement, les clés de `defaults` qui ont une valeur par défaut et qui
manquent dans le JSON sont ajoutées. Une clé déjà présente n'est pas modifiée.
Le catalogue est `DEFAULT_SETTINGS` dans `src/foldersConfig.ts`.

### Ajouter un dossier

Le bouton **+** ouvre d'abord la liste des hôtes SSH :

- La liste complète reste visible.
- L'hôte de la session Remote-SSH en cours (ou l'hôte du **+** dans l'arbre)
  est seulement présélectionné. On peut en choisir un autre.

Ensuite :

- **Chemin POSIX** : prérempli avec le dossier déjà ouvert pour cet alias s'il
  existe, sinon `defaults.DefaultFolder` ; le champ reste libre (on peut
  choisir tout autre chemin). En local, le parcours démarre sur le dossier
  `file://` ouvert s'il y en a un, sinon `~/`.
- **Nom affiché** : la partie du chemin **après** `DefaultFolder`, sans `/`
  initial. Exemple : `/opt/docker/projects/app-one` donne `app-one`.

### Vues

La vue **Dossiers A-Z** trie alphabétiquement (sauf si `SortAlphabetical` vaut `false`), affiche `App-One`
(majuscule en début de mot, après un espace ou un tiret) et, si
`GroupSameName` est vrai, regroupe les noms de la même famille
(`app-one`, `app-one-dev` sous **App**).

La vue **Derniers accès** liste les dernières connexions (hôte ou dossier),
triées par date. Un bouton **-** à droite retire une entrée de l'historique,
sans supprimer le favori. Le bouton en haut de la vue cycle : par hôte, puis
A-Z, puis derniers accès.

Réglage optionnel : `sshFolders.configPath`.
Le fichier SSH lu est `remote.SSH.configFile` s'il est défini, sinon `~/.ssh/config`.

Les alias SSH sont comparés sans tenir compte de la casse :
`Work-DockerDMZ-01` et `work-dockerdmz-01` désignent le même hôte.
La connexion Remote-SSH utilise l'alias tel qu'il est écrit dans le fichier SSH config.

## Publier

Comptes et jetons se créent dans le navigateur. L'identifiant public est
`cedric217` des deux côtés : éditeur Marketplace et namespace Open VSX.
Le compte Eclipse `Cedric2170` possède ce namespace, il n'en est pas le nom.
Ne pas écrire les jetons dans le dépôt.

### Release sur `main` (un seul commit)

Travailler et committer le détail sur **`dev`**. Quand la version `x.y.z` est prête
(`package.json`, `CHANGELOG.md`, What's New) :

~~~bash
npm run release:check
# puis, si tout est bon :
npm run release:main
# optionnel :
npm run release:main -- --tag
npm run release:main -- --publish
~~~

`npm run release:check` valide version / branche `dev`, affiche le diff
`dev` vs `origin/main`, exécute `npm run package` (VSIX + What's New) **sans**
modifier la branche `main`.

Cela publie sur `main` un commit `vX.Y.Z` avec **uniquement** le visage
Marketplace (contenu du VSIX : `out/`, l10n, media, docs, …) et les MD
publics — pas `src/`, `test/`, `out/test/`, ni `release-main*.sh`. Quatre
scripts publish sur `main` (hors VSIX). Détail dev reste sur `dev`. Skill :
`release-main`.

### Marketplace / Open VSX

Publication après release (contenu = commit sur `main`) :

~~~bash
git checkout main
git pull
npm ci
npm run publish:vscode
npm run publish:openvsx
~~~

`main` inclut `out/`, `package-lock.json` et les scripts `vsix-readme`, `prepackage-check`, `vscode-prepublish`, `verify-main-package` (exclus du VSIX par `.vscodeignore`).
`prepackage` refuse `src/`, `test/` ou `out/test/` sur `main`.
Developpement et `release:main` restent sur `dev`.

Depuis `dev` (build depuis les sources) :

~~~bash
npm run package
npm run publish:vscode
npm run publish:openvsx
~~~

`npm run package` écrit `vsix/ssh-folders-<version>.vsix` et, si elle manque, la section de cette version dans `vsix/README.md` (journal **interne**, souvent dérivé des commits ; y compris `x.y.z-1`). Une section déjà écrite n'est pas réécrite.
Pour une version publiable `x.y.z` : **rédiger d'abord** `## x.y.z` dans `CHANGELOG.md` (résumé public) ; le script ne fait que recopier cette section vers **What's New** du `README.md`. Il **n'écrit jamais** le git log / todo dans les docs publics. `publish:vscode`
repackage si besoin puis publie ce fichier. `publish:openvsx` envoie le même
`.vsix`. Le jeton Open VSX vient de `OVSX_PAT` ou de `npx ovsx login cedric217`.

Upload manuel sur le Marketplace : glisser le `.vsix` depuis `vsix/`.

Chaque registre refuse une version déjà publiée. Monter `version` avant
une mise à jour.

## Développement (F5)

L'extension n'est **pas** active dans la fenêtre où tu édites le code.
F5 ouvre une **seconde** fenêtre Cursor (Extension Development Host).

1. Ouvre le dossier du projet dans Cursor.
2. `npm install` puis `npm run compile`.
3. Exécuter et déboguer (`Cmd+Shift+D`), configuration **Run Extension**, F5.
   **Par défaut**, la fenêtre de test lit et écrit le JSON réel
   (`~/.ssh/extensions/ssh-folders.json`) et le fichier SSH config.
   Le mode est fixé par `.vscode/ssh-folders-dev.mode` (`real` ou `sandbox`),
   plus fiable que `SSH_FOLDERS_DEV` (l'env peut rester collée au process
   Cursor après un ancien lancement).
   **Run Extension (exemples)** / `npm run dev:host:exemples` → bac à sable.
   **Run Extension (isolé)** ajoute aussi `--disable-extensions` : thème D2
   Dark coupé, UI parfois noire.
4. Dans la fenêtre Extension Development Host, ouvre **SSH - Folders**.

Si F5 (ou Ctrl+F5) affiche *Extension host did not start in 10 seconds*
(`debugBrk: true`), le débogueur Cursor n'attache pas. Contournement :

~~~bash
npm run dev:host
~~~

Ou palette → *Tasks: Run Task* → **Run Extension Host (sans debug)**.
Sinon : `npm run package` puis installer le `.vsix`.

### Fichiers d'exemple (bac à sable)

Activer avec **Run Extension (exemples)** ou `npm run dev:host:exemples`
(écrit `sandbox` dans `.vscode/ssh-folders-dev.mode`). Un `.vsix` installé
ignore ce mode.

Dans ce mode, la vue lit une copie des fichiers `examples/` dans le
stockage de l'extension (semée une seule fois si absente). `~/.ssh/config`
et `~/.ssh/extensions/ssh-folders.json` ne sont pas écrits. Le titre de la
vue se termine par `· dev`. Ajouter ou supprimer un dossier modifie cette
copie et est conservé entre F5 / relances. Pour repartir des exemples :
`npm run dev:host:exemples:reset` (`SSH_FOLDERS_DEV_RESET=1`).

Pour recompiler après une modification : `npm run compile`, puis relancer F5.

Si l’activation échoue avec `command 'sshFolders.refresh' already exists` ou
`Cannot register multiple views with same id 'sshFolders'` : une **deuxième**
copie de l’extension tourne encore (souvent le `.vsix` installé dans la fenêtre
de test). Ferme les fenêtres Extension Development Host, relance F5, ou
désactive **SSH - Folders** dans la fenêtre de test (Extensions). La copie
installée est ignorée automatiquement quand une session F5 (mode développement)
est détectée, mais le plus fiable reste de ne pas avoir les deux en parallèle.
