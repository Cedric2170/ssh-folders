# `ssh-folders.json` configuration

[Français](configuration.fr.md)

File : `~/.ssh/extensions/ssh-folders.json` (`sshFolders.configPath` for another path). Schema : `remote-folders.schema.json` (copied on first launch). Open : **{}** button or *Open folders config*. Missing `defaults` keys are added without overwriting existing values. In the JSON editor, schema hovers (`description`) show French then English.

## Structure

| Key | Role |
| --- | --- |
| `defaults` | Global options |
| `local[]` | Local folders by `VirtualHost` |
| `folders` | Display label (or SSH `Host` alias) → remote folders |

The `folders` key is the label shown in SSH-Folders. `Source` (object block) is the SSH `Host` / Remote Explorer alias (not `HostName`) used to connect. Without `Source`, the key remains the SSH alias. Case-only differences = same host.

## Folder entries

**Remote** : key `folders.<label>` = folder array **or** object `{ "Source"?, "DefaultHostFolder"?, "items": [ … ] }`. `Source` links the label to the SSH alias. To show another name, rename the key and keep `Source` on the alias (e.g. `"HEIG prod"` with `"Source": "HEIG-Mon-01"`). When the label and `Source` differ, the host tooltip shows `label (Source)`. `FavoriteHosts`, `HiddenHosts`, `HostIconColors`, `IconColorFilters` and `HostScripts` match the **Source** alias, not the display label. `DefaultHostFolder` sets the folder opened on connect for that host (empty = no folder; overrides `defaults.DefaultHostFolder`). Each folder: required `path` (`/...`, no `~`); optional `label`, `favorite`, `color`.

On load, a missing `Source` is filled with the current key, and an array is rewritten as `{ "Source", "items" }` so the field is visible. Behavior stays the same while the key and `Source` match. A copy `ssh-folders.json.source.bak` is written on the first migration. Two keys with the same `Source` (case-insensitive): the first key wins.

Before:

```json
"HEIG-Mon-01": [
  { "path": "/opt/docker/projects", "label": "Projects" }
]
```

After automatic fill:

```json
"HEIG-Mon-01": {
  "Source": "HEIG-Mon-01",
  "items": [
    { "path": "/opt/docker/projects", "label": "Projects" }
  ]
}
```

**Local** (`local[]`) : required `VirtualHost` and `path` (`~/...` or absolute); optional `label`, `favorite`, `color`. Multiple rows may share a `VirtualHost`.

`favorite: true` : top under host and first in A-Z sort (single entry).

## Actions

The **Actions** section in the sidebar runs **Scan a folder**. Local groups are listed first. Choose a local group or an SSH host, then a registered folder. For a local group, **Other path…** opens the folder picker on this machine. The scan adds immediate subfolders that are not already in the JSON. Hidden names are skipped. An `ArchiveParents` folder (`_old`, `old`, …) is added itself; its contents are not scanned. On a remote host, the scan first runs SSH warmup when `ConnectWarmup` (or `HostConnectWarmup`) is enabled, then retries once if the connection fails.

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