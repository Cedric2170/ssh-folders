# `ssh-folders.json` configuration

[Français](configuration.fr.md)

File : `~/.ssh/extensions/ssh-folders.json` (`sshFolders.configPath` for another path). Schema : `remote-folders.schema.json` (copied on first launch). Open : **{}** button or *Open folders config*. Missing `defaults` keys are added without overwriting existing values. In the JSON editor, schema hovers (`description`) show French then English.

## Structure

| Key | Role |
| --- | --- |
| `defaults` | Global options |
| `local[]` | Local folders by `VirtualHost` |
| `folders` | Display label (or SSH `Host` alias) → remote folders |

The `folders` key is the displayed name. `Source` is the SSH alias used to connect. Aliases that differ only by case are the same host.

## Folder entries

**Remote**

| Field | Role |
| --- | --- |
| key | Name shown in SSH-Folders |
| `Source` | SSH alias (`Host`), used to connect |
| `DefaultHostFolder` | Folder opened when clicking the host. Empty = no folder |
| `items` | Folder list |

To show another name, rename the key and keep the alias in `Source`:

```json
"HEIG prod": {
  "Source": "HEIG-Mon-01",
  "DefaultHostFolder": "/home/USERNAME",
  "items": [
    { "path": "/opt/docker/projects", "label": "Projects" }
  ]
}
```

When the displayed name differs from `Source`, the tooltip shows both. Favorites, hiding, colors and scripts use `Source`.

Each folder: required `path` (`/...`, no `~`); optional `label`, `favorite` and `color`.

If `Source` is missing, it is added on load with the current key name.

**Local** (`local[]`) : required `VirtualHost` and `path` (`~/...` or absolute); optional `label`, `favorite`, `color`. Multiple rows may share a `VirtualHost`.

`favorite: true` : top under host and first in A-Z sort (single entry).

## Actions

The **Actions** section in the sidebar offers **Tidy JSON** and **Scan a folder**.

**Tidy JSON** rewrites `ssh-folders.json`: `defaults` keys by category (display, favorites, colors, scripts, warmup); `IconColorFilters`, `HostIconColors`, `HostScripts` and `HostConnectWarmup` keep their order, which decides execution. Hosts (`folders` and `VirtualHost`) and folders are sorted alphabetically.

**Scan a folder**. First choose **SSH host** or **Local group**. SSH: pick a host, then a registered folder or **Other path…** (POSIX path). Local: **VirtualHost** (list or free text), then browse folders on this machine starting at `defaults.DefaultLocalScanFolder` (default `~/Documents`). The scan adds immediate subfolders that are not already in the JSON. Hidden names are skipped. An `ArchiveParents` folder (`_old`, `old`, …) is added itself; its contents are not scanned. On a remote host, the scan first runs SSH warmup when `ConnectWarmup` (or `HostConnectWarmup`) is enabled, then retries once if the connection fails.

## `defaults`

| Key | Default | Effect |
| --- | --- | --- |
| `DefaultFolder` | `""` | Suggestion for `+` and labels ; empty = unset ; unrelated to host connect. |
| `DefaultLocalScanFolder` | `~/Documents` | Starting folder for local scan (VirtualHost) ; empty = `~/Documents`. |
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

`HostConnectWarmup` matches the SSH alias (`Source`). An exact alias ignores case; a pattern accepts `*` and `?`. The first matching entry wins.

```json
"ConnectWarmup": true,
"HostConnectWarmup": {
  "HEIG-Docker-10": false,
  "lab-*": false
}
```

`HiddenHosts` removes the host ; `FavoriteHosts` only affects order.

## Active entry color

Not in JSON : `workbench.colorCustomizations` → `sshFolders.activeForeground` (open connection or folder in this window).

## Connect / disconnect scripts

[hostScripts.en.md](hostScripts.en.md)

## Icon palette colors

[icon-colors.en.md](icon-colors.en.md)

Full sample : [examples/ssh-folders.example.json](../examples/ssh-folders.example.json)