# SSH - Folders

Liste les hôtes SSH et des dossiers distants favoris. Remote-SSH ouvre la connexion. Les dossiers locaux du poste se rangent sous un `VirtualHost`.

[English below.](#english)

## What's New

Dernière version uniquement. Historique complet : onglet **Changelog** du Marketplace (`CHANGELOG.md`).

<!-- latest-changelog:start -->
### 0.4.0

- Segment **Actions** dans la barre latérale : scanner un dossier local ou SSH et ajouter ses sous-dossiers immédiats ; mettre au propre `ssh-folders.json`.
- Scripts locaux (`defaults.HostScripts`) à l’ouverture et à la fermeture d’une session Remote-SSH.
- Nom d’hôte affiché distinct de l’alias SSH, via `Source`.
- Le scan distant lance le warmup SSH s’il est actif pour cet hôte, puis réessaie une fois si la connexion échoue.
- Filtres de couleur : un dossier peut être ciblé par son libellé.
<!-- latest-changelog:end -->

## Français

Interface disponible en anglais, français, allemand, espagnol et italien (selon la langue d’affichage de l’éditeur).

### Aperçu

Fichier d'exemple : [examples/ssh-folders.example.json](examples/ssh-folders.example.json) ([examples/ssh-config.example](examples/ssh-config.example)) — SSH fictifs `demo-*` / `work-*`, locaux `Prod` / `Dev`, archives `_old`/`old`, favoris, couleurs, filtres, scripts et warmup SSH (`ConnectWarmup` / `HostConnectWarmup`).

![Vue par hôte : hôtes SSH, VirtualHost locaux, couleurs et favoris](media/readme/vue-dossiers-couleurs.png)

Icônes : **server** = hôte SSH · **device-desktop** = VirtualHost local · **symbol-folder** = dossier (distant ou local ; le local se distingue par `· local`).

![Vue dossiers A-Z](media/readme/vue-dossiers-az.png)

![Vue derniers accès](media/readme/vue-derniers-acces.png)

Le segment **Actions**, dans la barre latérale, lance des opérations sur `ssh-folders.json`.

![Segment Actions : scanner un dossier et mettre au propre le JSON](media/readme/Actions.png)

**Scanner un dossier** ajoute les sous-dossiers immédiats d’un dossier local ou SSH. **Mettre au propre le JSON** réordonne les options, les hôtes et les dossiers.

### Fonctionnalités

- Hôtes depuis `~/.ssh/config` (ou `remote.SSH.configFile`).
- Favoris distants → Remote-SSH ; locaux → ouverture `file://` sous un `VirtualHost`.
- Trois vues : par hôte, A-Z, derniers accès.
- Segment **Actions** : scanner un dossier et ajouter ses sous-dossiers immédiats ; mettre au propre le JSON.
- Ajouter / renommer / supprimer depuis l'arbre ; ouvrir dans la fenêtre courante ou une nouvelle.

### Installation

1. Extensions → chercher `cedric217.ssh-folders`.
2. Installer aussi **Remote - SSH** (connexion distante).

### Configuration

Documentation :

- [Configuration](docs/configuration.fr.md)
- [Scripts à la connexion / déconnexion](docs/hostScripts.fr.md)
- [Couleurs d'icônes](docs/icon-colors.fr.md)

#### 1. Ouvrir le JSON

Bouton `{}` en haut de la vue, ou commande *Ouvrir la config des dossiers*.

Fichier par défaut : `~/.ssh/extensions/ssh-folders.json`  
(autre chemin : réglage `sshFolders.configPath`)

Au premier lancement, l'extension crée le fichier et copie le schéma à côté. Les clés `defaults` manquantes sont ajoutées sans écraser l'existant.

Exemple complet (toutes les options courantes) : [examples/ssh-folders.example.json](examples/ssh-folders.example.json).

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
| `folders.<libellé>` | Favoris distants. Clé = libellé SSH-Folders ; `Source` = alias `Host` SSH (pas le `HostName`). Détail : [docs/configuration.fr.md](docs/configuration.fr.md). |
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
| `ConnectWarmup` | `false` | Sondes `ssh` locales avant Remote-SSH (routage VPN / bastion). Voir l’exemple et [Configuration](docs/configuration.fr.md). |
| `HostConnectWarmup` | `{}` | Active ou désactive le warmup par alias ou motif (`work-*`, …) ; prime sur le global. |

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

Sample file: [examples/ssh-folders.example.json](examples/ssh-folders.example.json) ([examples/ssh-config.example](examples/ssh-config.example)) — fictional SSH `demo-*` / `work-*`, local `Prod` / `Dev`, `_old`/`old` archives, favorites, colors, filters, host scripts and SSH warmup (`ConnectWarmup` / `HostConnectWarmup`).

![By-host view: SSH hosts, local VirtualHosts, colors and favorites](media/readme/vue-dossiers-couleurs.png)

Icons: **server** = SSH host · **device-desktop** = local VirtualHost · **symbol-folder** = folder (remote or local; local shows `· local` in the description).

![A-Z folders view](media/readme/vue-dossiers-az.png)

![Recent connections view](media/readme/vue-derniers-acces.png)

The **Actions** section in the sidebar runs operations on `ssh-folders.json`.

![Actions section: scan a folder and tidy the JSON](media/readme/Actions.png)

**Scan a folder** adds the immediate subfolders of a local or SSH folder. **Tidy JSON** reorders options, hosts and folders.

### Features

- Hosts from `~/.ssh/config` (or `remote.SSH.configFile`).
- Remote favorites → Remote-SSH; local folders → `file://` under a `VirtualHost`.
- Three views: by host, A-Z, recent.
- **Actions** section: scan a folder and add its immediate subfolders; tidy the JSON.
- Add / rename / remove from the tree; open in the current window or a new one.

### Installation

1. Extensions → search `cedric217.ssh-folders`.
2. Also install **Remote - SSH** (remote connections).

### Configuration

Documentation:

- [Configuration](docs/configuration.en.md)
- [Connect / disconnect scripts](docs/hostScripts.en.md)
- [Icon colors](docs/icon-colors.en.md)

#### 1. Open the JSON

Use the `{}` button at the top of the view, or the *Open folders config* command.

Default file: `~/.ssh/extensions/ssh-folders.json`  
(other path: `sshFolders.configPath` setting)

On first launch, the extension creates the file and copies the schema next to it. Missing `defaults` keys are added without overwriting existing values.

Full sample (common options): [examples/ssh-folders.example.json](examples/ssh-folders.example.json).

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
| `folders.<label>` | Remote favorites. Key = SSH-Folders label; `Source` = SSH `Host` alias (not `HostName`). See [docs/configuration.en.md](docs/configuration.en.md). |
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
| `ConnectWarmup` | `false` | Local `ssh` probes before Remote-SSH (VPN / bastion routing). See the sample file and [Configuration](docs/configuration.en.md). |
| `HostConnectWarmup` | `{}` | Enable or disable warmup per alias or pattern (`work-*`, …); overrides the global flag. |

Folders: `"favorite": true` on an entry (or context menu ★) — top under the host and first in A-Z sort.

#### 4. Active entry color

Not in the JSON. Editor Settings:

~~~json
"workbench.colorCustomizations": {
  "sshFolders.activeForeground": "#3fb950"
}
~~~
