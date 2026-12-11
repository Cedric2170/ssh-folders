# Icon colors and filters

[Français](icon-colors.fr.md)

Host and folder are **independent** (no inheritance). **One** palette color per entry.

**Host priority** : `FavoriteHostIconColor` (when alias is in `FavoriteHosts`) → `HostIconColors` → `IconColorFilters` (first match) → neutral.

**Folder priority** : entry `color` → `IconColorFilters` → neutral. **Active** and **system archive** beat the palette.

## Palette (20 names)

`green`, `blue`, `orange`, `red`, `purple`, `yellow`, `cyan`, `teal`, `magenta`, `pink`, `brown`, `grey`, `lime`, `indigo`, `gold`, `coral`, `olive`, `navy`, `rose`, `amber`.

Aliases include French forms (`vert`, `bleu`, `gris`/`gray`, `marron`, etc.) and English.

Tints use the VS Code theme (no hex in JSON). **`grey`** is a muted shade close to archives; use it in filters (`archive`, `*_old*`). **System archive** (`ArchiveParents`, gray styling) still wins over the palette.

## Explicit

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

`HostIconColors` : keys are **host / VirtualHost aliases** only (not folder paths). Exact or pattern (`work*`, `demo*`, case-insensitive) ; JSON order = first matching key.

To color **folders** whose path contains `shared`, use a `path` filter (not `HostIconColors`) :

~~~json
"IconColorFilters": [
  { "scope": "folder", "path": "*shared*", "color": "green" }
]
~~~

## Filters

Ordered array in `defaults.IconColorFilters`. Set criteria must all match (AND). `*`, `?` wildcards on `name`, `label`, and `path`.

| Field | Role |
| --- | --- |
| `scope` | `host` or `folder` (required) |
| `color` | Palette name (required) |
| `name` | Pattern on alias (host : alias ; folder : parent alias) |
| `label` | Pattern on the folder entry `label` field (`scope` `folder` only) |
| `path` | Pattern on the **full** POSIX path (folders). Optional: when omitted, the filter does not restrict path |
| `favorite` | `true` when entry is a favorite |
| `archive` | `true` when archive (`ArchiveParents`, folders only) |

To color by display label (e.g. `traefik`), use `label` instead of a bare segment in `path` :

~~~json
{ "scope": "folder", "label": "traefik", "color": "coral" }
~~~

Combine with `path` when you need a tighter match :

~~~json
{ "scope": "folder", "label": "traefik", "path": "*/traefik", "color": "coral" }
~~~

On upgrade, a legacy filter `{ "path": "traefik" }` (no `/` or wildcards) is rewritten as `{ "label": "traefik" }`; the previous JSON is copied next to the config file (`*.icon-color-filters.bak`).

Example :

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

Array order decides conflicts (e.g. favorite vs archive). `HostIconColors["work-prod"]` wins over a `work-*` filter for that host.

**Active** entry : editor `sshFolders.activeForeground` (not JSON palette).