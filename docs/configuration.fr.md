# Configuration `ssh-folders.json`

[English](configuration.en.md)

Fichier : `~/.ssh/extensions/ssh-folders.json` (`sshFolders.configPath` pour un autre chemin). Schéma : `remote-folders.schema.json` (copié au premier lancement). Ouverture : bouton **{}** ou *Ouvrir la config des dossiers*. Les clés `defaults` manquantes sont ajoutées sans écraser l'existant. Dans l’éditeur JSON, les infobulles du schéma (`description`) sont en français puis en anglais.

## Structure

| Clé | Rôle |
| --- | --- |
| `defaults` | Options globales |
| `local[]` | Dossiers locaux par `VirtualHost` |
| `folders` | Libellé affiché (ou alias `Host` SSH) → dossiers distants |

La clé `folders` est le libellé affiché dans SSH-Folders. `Source` (bloc objet) est l'alias du `Host` SSH / Remote Explorer (pas `HostName`), utilisé pour la connexion. Sans `Source`, la clé reste l'alias SSH. Alias identiques à la casse près = même hôte.

## Entrées dossier

**Distant** : clé `folders.<libellé>` = tableau de dossiers **ou** objet `{ "Source"?, "DefaultHostFolder"?, "items": [ … ] }`. `Source` relie le libellé à l'alias SSH. Pour afficher un autre nom, renommer la clé et laisser `Source` sur l'alias (ex. `"HEIG prod"` avec `"Source": "HEIG-Mon-01"`). Si le libellé et `Source` diffèrent, l'infobulle de l'hôte affiche `libellé (Source)`. `FavoriteHosts`, `HiddenHosts`, `HostIconColors`, `IconColorFilters` et `HostScripts` ciblent l'alias **Source**, pas le libellé. `DefaultHostFolder` fixe le dossier à la connexion sur cet hôte (vide = sans dossier ; prime sur `defaults.DefaultHostFolder`). Chaque dossier : `path` obligatoire (`/...`, pas de `~`) ; `label`, `favorite`, `color` optionnels.

Au chargement, un `Source` absent est ajouté avec la valeur de la clé, et un tableau est réécrit en objet `{ "Source", "items" }` pour exposer le champ. Tant que la clé et `Source` coïncident, le comportement ne change pas. Une copie `ssh-folders.json.source.bak` est écrite à la première migration. Deux clés avec le même `Source` (sans casse) : la première clé l'emporte.

Avant :

```json
"HEIG-Mon-01": [
  { "path": "/opt/docker/projects", "label": "Projects" }
]
```

Après complément automatique :

```json
"HEIG-Mon-01": {
  "Source": "HEIG-Mon-01",
  "items": [
    { "path": "/opt/docker/projects", "label": "Projects" }
  ]
}
```

**Local** (`local[]`) : `VirtualHost` et `path` obligatoires (`~/...` ou absolu) ; `label`, `favorite`, `color` optionnels. Plusieurs lignes peuvent partager un `VirtualHost`.

`favorite: true` : en tête sous l'hôte et en tête du tri en vue A-Z (une seule entrée).

## Actions

Le segment **Actions** de la barre latérale lance **Scanner un dossier**. Les groupes locaux sont proposés en premier. Choisir un groupe local ou un hôte SSH, puis un dossier déjà enregistré. Pour un groupe local, **Autre chemin…** ouvre le sélecteur de dossiers du poste. Le scan ajoute les sous-dossiers immédiats absents du JSON. Les noms cachés sont ignorés. Un dossier `ArchiveParents` (`_old`, `old`, …) est ajouté lui-même ; son contenu n'est pas parcouru. Sur un hôte distant, le scan lance d'abord le warmup SSH si `ConnectWarmup` (ou `HostConnectWarmup`) est actif, puis réessaie une fois en cas d'échec de connexion.

## `defaults`

| Clé | Défaut | Effet |
| --- | --- | --- |
| `DefaultFolder` | `""` | Proposition au `+` et pour le libellé ; vide = rien ; indépendant du clic hôte. |
| `DefaultHostFolder` | `/home/USERNAME` | Dossier ouvert à la connexion directe hôte (fenêtre actuelle / nouvelle) ; `USERNAME` = `User` SSH ou login local ; vide = pas de dossier. Surcharge par alias dans `folders.<alias>.DefaultHostFolder`. |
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

`HiddenHosts` retire l'hôte ; `FavoriteHosts` ne fait que l'ordre d'affichage.

## Couleur d'entrée active

Hors JSON : `workbench.colorCustomizations` → `sshFolders.activeForeground` (connexion ou dossier ouvert dans la fenêtre).

## Scripts connexion / déconnexion

[hostScripts.fr.md](hostScripts.fr.md)

## Couleurs d'icônes (palette)

[icon-colors.fr.md](icon-colors.fr.md)

Exemple complet : [examples/ssh-folders.example.json](../examples/ssh-folders.example.json)