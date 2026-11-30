# SSH - Folders

Liste les hôtes SSH et des dossiers distants favoris. Remote-SSH ouvre la connexion. Les dossiers locaux du poste se rangent sous un `VirtualHost`.

[English below.](#english)

## What's New

Dernière version uniquement. Historique complet : onglet **Changelog** du Marketplace (`CHANGELOG.md`).

<!-- latest-changelog:start -->
### 0.3.1

- Favoris : `FavoriteHosts` (teinte `FavoriteHostIconColor`) et `favorite` sur les dossiers (en tête, une entrée par élément).
- Multi-langue : anglais, français, allemand, espagnol, italien (`package.nls` + `vscode.l10n`).
- Couleurs d’icônes : palette 20 couleurs, `HostIconColors`, `IconColorFilters` (hôte / chemin).
- Archives : `ArchiveParents` (`_old` / `old`) — grisées, en fin de liste, sous-projets imbriqués et dépliables.
- Ajout `+` : chemin proposé via `DefaultFolder` / dossier ouvert ; création du chemin absent (`mkdir -p`, parents inclus), y compris à l’ouverture.
- `VirtualHostPosition` : placement des groupes locaux vs hôtes SSH.
- Docs : `docs/configuration.{fr,en}.md`, `docs/icon-colors.{fr,en}.md` ; exemples génériques `demo-*` / `work-*`.
<!-- latest-changelog:end -->

## Français

Interface disponible en anglais, français, allemand, espagnol et italien (selon la langue d’affichage de l’éditeur).

### Aperçu

Fichier d'exemple : `examples/ssh-folders.example.json` (+ `examples/ssh-config.example`) — SSH fictifs `demo-*` / `work-*`, locaux `Prod` / `Dev`, archives `_old`/`old`, favoris, couleurs et filtres.

![Vue par hôte : hôtes SSH, VirtualHost locaux, couleurs et favoris](media/readme/vue-dossiers-couleurs.png)

Icônes : **server** = hôte SSH · **device-desktop** = VirtualHost local · **symbol-folder** = dossier (distant ou local ; le local se distingue par `· local`).

![Vue dossiers A-Z](media/readme/vue-dossiers-az.png)

![Vue derniers accès](media/readme/vue-derniers-acces.png)

### Fonctionnalités

- Hôtes depuis `~/.ssh/config` (ou `remote.SSH.configFile`).
- Favoris distants → Remote-SSH ; locaux → ouverture `file://` sous un `VirtualHost`.
- Trois vues : par hôte, A-Z, derniers accès.
- Ajouter / renommer / supprimer depuis l'arbre ; ouvrir dans la fenêtre courante ou une nouvelle.

### Installation

1. Extensions → chercher `cedric217.ssh-folders`.
2. Installer aussi **Remote - SSH** (connexion distante).

### Configuration

Documentation : [config (fr)](docs/configuration.fr.md) · [config (en)](docs/configuration.en.md) · [couleurs (fr)](docs/icon-colors.fr.md) · [colors (en)](docs/icon-colors.en.md)

#### 1. Ouvrir le JSON

Bouton `{}` en haut de la vue, ou commande *Ouvrir la config des dossiers*.

Fichier par défaut : `~/.ssh/extensions/ssh-folders.json`  
(autre chemin : réglage `sshFolders.configPath`)

Au premier lancement, l'extension crée le fichier et copie le schéma à côté. Les clés `defaults` manquantes sont ajoutées sans écraser l'existant.

#### 2. Minimal utile

~~~json
{
  "$schema": "./remote-folders.schema.json",
  "defaults": {
    "DefaultFolder": "/opt/docker/projects"
  },
  "local": [
    { "VirtualHost": "Prod", "path": "~/Documents/Projets", "label": "Projets" }
  ],
  "folders": {
    "mon-serveur": [
      { "path": "/opt/docker/projects/app-one", "label": "App-one" }
    ]
  }
}
~~~

| Champ | Rôle |
| --- | --- |
| `folders.<Host>` | Favoris distants. Clé = alias `Host` du SSH config (pas le `HostName`). Chemin POSIX absolu (`/...`). |
| `local[].VirtualHost` | Nom du groupe local affiché comme un serveur. |
| `local[].path` | Chemin local absolu ou `~/...` (dossiers seulement). |
| `local[].label` / `folders[].label` | Libellé affiché (sinon nom du dossier). |

#### 3. Options `defaults` (courantes)

| Clé | Défaut | Effet |
| --- | --- | --- |
| `DefaultFolder` | `""` | Proposition de base au `+` (éditable librement) et aide au libellé ; vide = non défini ; pas d’ouverture au clic hôte. |
| `local` | `[]` | Dossiers locaux (`VirtualHost`) ; tableau vide si inutilisé (toujours présent pour documenter l’option). |
| `RecentLimit` | `20` | Taille de la vue derniers accès (1–100). |
| `SortAlphabetical` | `true` | Tri A-Z des hôtes et dossiers. |
| `GroupSameName` | `true` | Regroupe les noms proches en vue A-Z. |
| `HiddenHosts` | `[]` | Masque des alias (`hide*`, …). |
| `FavoriteHosts` | `[]` | Hôtes / VirtualHost en tête de la vue par hôte. |
| `RepeatFavoriteHostsInList` | `false` | Doublon volontaire : favoris épinglés + liste complète (`false` = une entrée). |
| `FavoriteHostIconColor` | `""` | Couleur des hôtes favoris (prime sur `HostIconColors` et filtres). |
| `LastFolder` | `Projects`, `_old` | Libellés placés en fin de liste. |
| `ArchiveParents` | `_old`, `old` | Parent immédiat → archive (grisé, fin de liste, regroupé à part en A-Z). |
| `VirtualHostPosition` | `alphabet` | Place des VirtualHost dans la vue par hôte : `alphabet` (mélangés), `top`, `bottom`. Favoris toujours en tête. |

Dossiers : `"favorite": true` sur une entrée (ou menu contextuel ★) — en tête sous l’hôte et en tête du tri A-Z.

#### 4. Couleur de l'entrée active

Pas dans le JSON. Settings de l'éditeur :

~~~json
"workbench.colorCustomizations": {
  "sshFolders.activeForeground": "#3fb950"
}
~~~

## English

UI available in English, French, German, Spanish, and Italian (follows the editor display language).

### Overview

Sample file: `examples/ssh-folders.example.json` (+ `examples/ssh-config.example`) — fictional SSH `demo-*` / `work-*`, local `Prod` / `Dev`, `_old`/`old` archives, favorites, colors and filters.

![By-host view: SSH hosts, local VirtualHosts, colors and favorites](media/readme/vue-dossiers-couleurs.png)

Icons: **server** = SSH host · **device-desktop** = local VirtualHost · **symbol-folder** = folder (remote or local; local shows `· local` in the description).

![A-Z folders view](media/readme/vue-dossiers-az.png)

![Recent connections view](media/readme/vue-derniers-acces.png)

### Features

- Hosts from `~/.ssh/config` (or `remote.SSH.configFile`).
- Remote favorites → Remote-SSH; local folders → `file://` under a `VirtualHost`.
- Three views: by host, A-Z, recent.
- Add / rename / remove from the tree; open in the current window or a new one.

### Installation

1. Extensions → search `cedric217.ssh-folders`.
2. Also install **Remote - SSH** (remote connections).

### Configuration

Docs : [config (fr)](docs/configuration.fr.md) · [config (en)](docs/configuration.en.md) · [couleurs (fr)](docs/icon-colors.fr.md) · [colors (en)](docs/icon-colors.en.md)

#### 1. Open the JSON

Use the `{}` button at the top of the view, or the *Open folders config* command.

Default file: `~/.ssh/extensions/ssh-folders.json`  
(other path: `sshFolders.configPath` setting)

On first launch, the extension creates the file and copies the schema next to it. Missing `defaults` keys are added without overwriting existing values.

#### 2. Minimal useful example

~~~json
{
  "$schema": "./remote-folders.schema.json",
  "defaults": {
    "DefaultFolder": "/opt/docker/projects"
  },
  "local": [
    { "VirtualHost": "Prod", "path": "~/Documents/Projects", "label": "Projects" }
  ],
  "folders": {
    "my-server": [
      { "path": "/opt/docker/projects/app-one", "label": "App-one" }
    ]
  }
}
~~~

| Field | Role |
| --- | --- |
| `folders.<Host>` | Remote favorites. Key = SSH config `Host` alias (not `HostName`). Absolute POSIX path (`/...`). |
| `local[].VirtualHost` | Local group name shown like a server. |
| `local[].path` | Absolute local path or `~/...` (folders only). |
| `local[].label` / `folders[].label` | Display label (otherwise folder name). |

#### 3. Common `defaults`

| Key | Default | Effect |
| --- | --- | --- |
| `DefaultFolder` | `""` | Base suggestion for `+` (freely editable) and label hint; empty = unset; host click does not open it. |
| `local` | `[]` | Local folders (`VirtualHost`); empty array if unused (always present to document the option). |
| `RecentLimit` | `20` | Recent view size (1–100). |
| `SortAlphabetical` | `true` | A-Z sort for hosts and folders. |
| `GroupSameName` | `true` | Groups similar names in the A-Z view. |
| `HiddenHosts` | `[]` | Hides aliases (`hide*`, …). |
| `FavoriteHosts` | `[]` | Hosts / VirtualHosts pinned at the top of the by-host view. |
| `RepeatFavoriteHostsInList` | `false` | Pin favorites and repeat them in the sorted list (`false` = single entry). |
| `FavoriteHostIconColor` | `""` | Tint for favorite hosts (beats `HostIconColors` and filters). |
| `LastFolder` | `Projects`, `_old` | Labels kept at the end of lists. |
| `ArchiveParents` | `_old`, `old` | Immediate parent → archive (grayed, end of lists, separate A-Z groups). |
| `VirtualHostPosition` | `alphabet` | VirtualHost placement in by-host view: `alphabet` (mixed), `top`, `bottom`. Favorites always first. |

Folders: `"favorite": true` on an entry (or context menu ★) — top under the host and first in A-Z sort.

#### 4. Active entry color

Not in the JSON. Editor Settings:

~~~json
"workbench.colorCustomizations": {
  "sshFolders.activeForeground": "#3fb950"
}
~~~
