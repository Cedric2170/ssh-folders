# Configuration `ssh-folders.json`

[English](configuration.en.md)

Fichier : `~/.ssh/extensions/ssh-folders.json` (`sshFolders.configPath` pour un autre chemin). Schéma : `remote-folders.schema.json` (copié au premier lancement). Ouverture : bouton **{}** ou *Ouvrir la config des dossiers*. Les clés `defaults` manquantes sont ajoutées sans écraser l'existant. Dans l’éditeur JSON, les infobulles du schéma (`description`) sont en français puis en anglais.

## Structure

| Clé | Rôle |
| --- | --- |
| `defaults` | Options globales |
| `local[]` | Dossiers locaux par `VirtualHost` |
| `folders` | Libellé affiché (ou alias `Host` SSH) → dossiers distants |

La clé `folders` est le nom affiché. `Source` est l'alias SSH utilisé pour la connexion. Deux alias qui ne diffèrent que par la casse désignent le même hôte.

## Entrées dossier

**Distant**

| Champ | Rôle |
| --- | --- |
| clé | Nom affiché dans SSH-Folders |
| `Source` | Alias SSH (`Host`), utilisé pour la connexion |
| `DefaultHostFolder` | Dossier ouvert au clic sur l'hôte. Vide = aucun dossier |
| `items` | Liste des dossiers |

Pour afficher un autre nom, renommer la clé et laisser l'alias dans `Source` :

```json
"HEIG prod": {
  "Source": "HEIG-Mon-01",
  "DefaultHostFolder": "/home/USERNAME",
  "items": [
    { "path": "/opt/docker/projects", "label": "Projects" }
  ]
}
```

Si le nom affiché diffère de `Source`, l'infobulle indique les deux. Favoris, masquage, couleurs et scripts se basent sur `Source`.

Chaque dossier : `path` obligatoire (`/...`, sans `~`) ; `label`, `favorite` et `color` optionnels.

Si `Source` manque, il est ajouté au chargement avec le nom actuel de la clé.

**Local** (`local[]`) : `VirtualHost` et `path` obligatoires (`~/...` ou absolu) ; `label`, `favorite`, `color` optionnels. Plusieurs lignes peuvent partager un `VirtualHost`.

`favorite: true` : en tête sous l'hôte et en tête du tri en vue A-Z (une seule entrée).

## Actions

Le segment **Actions** de la barre latérale propose **Mettre au propre le JSON** et **Scanner un dossier**.

**Mettre au propre le JSON** réécrit `ssh-folders.json` : clés `defaults` par catégorie (affichage, favoris, couleurs, scripts, warmup) ; `IconColorFilters`, `HostIconColors`, `HostScripts` et `HostConnectWarmup` conservent leur ordre, qui décide de l'exécution. Les hôtes (`folders` et `VirtualHost`) et les dossiers sont classés alphabétiquement.

**Scanner un dossier**. Choisir d'abord **Hôte SSH** ou **Groupe local**. SSH : hôte puis dossier enregistré ou **Autre chemin…** (chemin POSIX). Local : **VirtualHost** (liste ou saisie libre), puis navigation dans les dossiers du poste à partir de `defaults.DefaultLocalScanFolder` (`~/Documents` par défaut). Le scan ajoute les sous-dossiers immédiats absents du JSON. Les noms cachés sont ignorés. Un dossier `ArchiveParents` (`_old`, `old`, …) est ajouté lui-même ; son contenu n'est pas parcouru. Sur un hôte distant, le scan lance d'abord le warmup SSH si `ConnectWarmup` (ou `HostConnectWarmup`) est actif, puis réessaie une fois en cas d'échec de connexion.

## `defaults`

| Clé | Défaut | Effet |
| --- | --- | --- |
| `DefaultFolder` | `""` | Proposition au `+` et pour le libellé ; vide = rien ; indépendant du clic hôte. |
| `DefaultHostFolder` | `/home/USERNAME` | Dossier ouvert à la connexion directe hôte (fenêtre actuelle / nouvelle) ; `USERNAME` = `User` SSH ou login local ; vide = pas de dossier. Surcharge par alias dans `folders.<alias>.DefaultHostFolder`. |
| `DefaultLocalScanFolder` | `~/Documents` | Dossier de départ du scan local (VirtualHost) ; vide = `~/Documents`. |
| `RecentLimit` | `20` | Vue derniers accès (1–100). |
| `SortAlphabetical` | `true` | Tri A-Z (sauf derniers accès). |
| `GroupSameName` | `true` | Regroupement familles de noms en vue A-Z. |
| `HiddenHosts` | `[]` | Alias masqués ; `*`, `?` ; sans casse. |
| `FavoriteHosts` | `[]` | Hôtes / VirtualHost en tête (vue par hôte, icône étoile). |
| `RepeatFavoriteHostsInList` | `false` | `true` : groupe **Favoris** + même hôte dans la liste triée ; `false` : une entrée (favoris en tête via le tri). |
| `FavoriteHostIconColor` | `""` | Palette pour les alias de `FavoriteHosts` ; vide = pas de teinte dédiée. Prime sur `HostIconColors` et `IconColorFilters`. |
| `LastFolder` | `Projects`, `_old` | Libellés en fin de liste (ordre du tableau). |
| `ArchiveParents` | `_old`, `old` | Parent **immédiat** du chemin = archive (grisé, fin, A-Z séparé). Le dossier `…/_old` lui-même n'est pas archive. |
| `VirtualHostPosition` | `alphabet` | `alphabet` \| `top` \| `bottom` ; favoris toujours en tête. |
| `ActiveColor` | `green` | Conservé dans le JSON ; **sans effet** (voir couleur active ci-dessous). |
| `HostScripts` | (voir doc) | Commandes shell **locales** à l’ouverture (`connect`) ou la fermeture (`disconnect`) Remote-SSH. `host` = alias exact ou motif. Tableau vide = désactivé. |
| `ConnectWarmup` | `false` | Avant Remote-SSH : sondes `ssh` locales pour établir le routage (VPN, bastion…). |
| `ConnectWarmupAttempts` | `2` | Nombre de sondes (1–5). |
| `ConnectWarmupDelayMs` | `1500` | Pause (ms) entre deux sondes. |
| `HostConnectWarmup` | `{}` | Par alias ou motif : active ou désactive le warmup ; prime sur le global. |

`HostConnectWarmup` cible l'alias SSH (`Source`). Un alias exact ignore la casse ; un motif accepte `*` et `?`. La première entrée correspondante l'emporte.

```json
"ConnectWarmup": true,
"HostConnectWarmup": {
  "HEIG-Docker-10": false,
  "lab-*": false
}
```

`HiddenHosts` retire l'hôte ; `FavoriteHosts` ne fait que l'ordre d'affichage.

## Couleur d'entrée active

Hors JSON : `workbench.colorCustomizations` → `sshFolders.activeForeground` (connexion ou dossier ouvert dans la fenêtre).

## Scripts connexion / déconnexion

[hostScripts.fr.md](hostScripts.fr.md)

## Couleurs d'icônes (palette)

[icon-colors.fr.md](icon-colors.fr.md)

Exemple complet : [examples/ssh-folders.example.json](../examples/ssh-folders.example.json)