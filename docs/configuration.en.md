# `ssh-folders.json` configuration

[Français](configuration.fr.md)

File : `~/.ssh/extensions/ssh-folders.json` (`sshFolders.configPath` for another path). Schema : `remote-folders.schema.json` (copied on first launch). Open : **{}** button or *Open folders config*. Missing `defaults` keys are added without overwriting existing values. In the JSON editor, schema hovers (`description`) show French then English.

## Structure

| Key | Role |
| --- | --- |
| `defaults` | Global options |
| `local[]` | Local folders by `VirtualHost` |
| `folders` | SSH `Host` alias → remote folders |

`folders` keys match SSH `Host` aliases (not `HostName`). Case-only differences = same host.

## Folder entries

**Remote** : key `folders.<alias>` = folder array **or** object `{ "DefaultHostFolder"?, "items": [ … ] }` to set connect folder for that host (empty = no folder; overrides `defaults.DefaultHostFolder`). Each folder : required `path` (`/...`, no `~`); optional `label`, `favorite`, `color`.

**Local** (`local[]`) : required `VirtualHost` and `path` (`~/...` or absolute); optional `label`, `favorite`, `color`. Multiple rows may share a `VirtualHost`.

`favorite: true` : top under host and first in A-Z sort (single entry).

## `defaults`

| Key | Default | Effect |
| --- | --- | --- |
| `DefaultFolder` | `""` | Suggestion for `+` and labels ; empty = unset ; unrelated to host connect. |
| `DefaultHostFolder` | `/home/USERNAME` | Folder on direct host connect (current / new window) ; `USERNAME` = SSH `User` or local login ; empty = no folder. Per-host override in `folders.<alias>.DefaultHostFolder`. |
| `RecentLimit` | `20` | Recent view size (1–100). |
| `SortAlphabetical` | `true` | A-Z sort (except recent view). |
| `GroupSameName` | `true` | Group name families in A-Z view. |
| `HiddenHosts` | `[]` | Hidden aliases ; `*`, `?` ; case-insensitive. |
| `FavoriteHosts` | `[]` | Hosts / VirtualHosts at top of by-host view (star icon). |
| `RepeatFavoriteHostsInList` | `false` | `true` : **Favorites** group + same host in the sorted list below ; `false` : single entry (favorites first via sort). |
| `FavoriteHostIconColor` | `""` | Palette for aliases in `FavoriteHosts` ; empty = no dedicated tint. Beats `HostIconColors` and `IconColorFilters`. |
| `LastFolder` | `Projects`, `_old` | Labels at list end (array order). |
| `ArchiveParents` | `_old`, `old` | Path's **immediate** parent name = archive (grayed, end, separate A-Z). Folder `…/_old` itself is not archive. |
| `VirtualHostPosition` | `alphabet` | `alphabet` \| `top` \| `bottom` ; favorites always first. |
| `ActiveColor` | `green` | Kept in JSON ; **no effect** (see active color below). |
| `HostScripts` | (see doc) | **Local** shell on Remote-SSH `connect` / `disconnect`. `host` = exact alias or pattern. Empty array = disabled. |
| `ConnectWarmup` | `false` | Before Remote-SSH: local `ssh` probes to establish routing (VPN, bastion…). |
| `ConnectWarmupAttempts` | `2` | Probe count (1–5). |
| `ConnectWarmupDelayMs` | `1500` | Delay (ms) between probes. |
| `HostConnectWarmup` | `{}` | Per alias or pattern: enable or disable warmup; overrides global. |

`HiddenHosts` removes the host ; `FavoriteHosts` only affects order.

## Active entry color

Not in JSON : `workbench.colorCustomizations` → `sshFolders.activeForeground` (open connection or folder in this window).

## Connect / disconnect scripts

[hostScripts.en.md](hostScripts.en.md)

## Icon palette colors

[icon-colors.en.md](icon-colors.en.md)

Full sample : [examples/ssh-folders.example.json](../examples/ssh-folders.example.json)