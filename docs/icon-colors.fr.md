# Couleurs d'icônes et filtres

[English](icon-colors.en.md)

Hôte et dossier sont **indépendants** (pas d'héritage). **Une** couleur palette par entrée.

**Priorité hôte** : `FavoriteHostIconColor` (si alias dans `FavoriteHosts`) → `HostIconColors` → `IconColorFilters` (premier match) → neutre.

**Priorité dossier** : `color` sur l'entrée → `IconColorFilters` → neutre. **Actif** et **archive système** passent avant la palette.

## Palette (20 noms)

`green`, `blue`, `orange`, `red`, `purple`, `yellow`, `cyan`, `teal`, `magenta`, `pink`, `brown`, `grey`, `lime`, `indigo`, `gold`, `coral`, `olive`, `navy`, `rose`, `amber`.

Alias possibles : `vert`, `bleu`, `rouge`, `violet`, `jaune`, `gris`/`gray`, `marron`, `or`, `corail`, `marine`, `ambre`, `citron`, `turquoise`, etc. (anglais et français).

Teintes via le thème VS Code (pas de hex dans le JSON). **`grey`** : teinte atténuée proche des archives ; vous pouvez l’utiliser dans les filtres (`archive`, `*_old*`). Le style **archive système** (`ArchiveParents`, grisage) prime toujours sur la palette.

## Explicite

~~~json
"defaults": {
  "FavoriteHostIconColor": "gold",
  "HostIconColors": { "work-prod": "blue", "Prod": "orange" }
},
"folders": {
  "demo-web": [
    { "path": "/opt/projects/app", "color": "green" }
  ]
},
"local": [
  { "VirtualHost": "Dev", "path": "~/dev", "color": "purple" }
]
~~~

`HostIconColors` : clés = **alias** SSH ou `VirtualHost` uniquement (pas le chemin d'un dossier). Exact ou motif (`work*`, `demo*`, sans casse) ; ordre JSON = première clé qui matche l'alias.

Pour un **dossier** dont le chemin contient `shared`, utiliser un filtre `path` (pas `HostIconColors`) :

~~~json
"IconColorFilters": [
  { "scope": "folder", "path": "*shared*", "color": "green" }
]
~~~

## Filtres

Tableau ordonné dans `defaults.IconColorFilters`. Critères présents = tous requis (ET). Jokers `*`, `?` sur `name`, `label` et `path`.

| Champ | Rôle |
| --- | --- |
| `scope` | `host` ou `folder` (obligatoire) |
| `color` | Palette (obligatoire) |
| `name` | Motif sur alias (hôte : alias ; dossier : alias parent) |
| `label` | Motif sur le champ `label` de l'entrée dossier (`scope` `folder` uniquement) |
| `path` | Motif sur le chemin POSIX **complet** (dossiers). Optionnel : si absent, le filtre ne restreint pas le chemin |
| `favorite` | `true` si entrée favorite |
| `archive` | `true` si archive (`ArchiveParents`, dossiers seulement) |

Pour colorier un dossier par son libellé (ex. `traefik`), préférer `label` plutôt qu'un segment dans `path` :

~~~json
{ "scope": "folder", "label": "traefik", "color": "coral" }
~~~

Affinez avec `path` si besoin (ex. exclure un autre hôte ou un chemin voisin) :

~~~json
{ "scope": "folder", "label": "traefik", "path": "*/traefik", "color": "coral" }
~~~

À la mise à jour, un ancien filtre `{ "path": "traefik" }` (sans `/` ni joker) est converti en `{ "label": "traefik" }` ; une copie du JSON d'origine est enregistrée à côté du fichier config (`*.icon-color-filters.bak`).

Exemple :

~~~json
"IconColorFilters": [
  { "scope": "host", "name": "work-*", "color": "purple" },
  { "scope": "host", "favorite": true, "color": "yellow" },
  { "scope": "folder", "favorite": true, "color": "yellow" },
  { "scope": "folder", "archive": true, "color": "grey" },
  { "scope": "folder", "path": "*shared*", "color": "green" },
  { "scope": "folder", "path": "*_old*", "color": "grey" },
  { "scope": "folder", "label": "traefik", "color": "coral" }
]
~~~

L'ordre du tableau tranche (ex. favori vs archive). `HostIconColors["work-prod"]` prime sur un filtre `work-*` pour cet hôte.

Entrée **active** : `sshFolders.activeForeground` dans les réglages éditeur (hors palette JSON).