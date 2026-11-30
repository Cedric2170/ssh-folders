# Connect / disconnect scripts (`HostScripts`)

[Français](hostScripts.fr.md)

See also : [configuration](configuration.en.md) · schema key `defaults.HostScripts` in `ssh-folders.json`.

`defaults.HostScripts` runs **shell commands on your local machine** (where Cursor / VS Code runs) when a **Remote-SSH** window opens or closes. Commands are **not** run on the remote server.

| Field | Role |
| --- | --- |
| `host` | SSH `Host` **alias** (as in `~/.ssh/config`), **exact** or **pattern** (`*`, `?`, case-insensitive). |
| `when` | `connect` : first window opened for that host · `disconnect` : last window closed for that host. |
| `command` | Local shell one-liner (`shell: true`), background. |

Multiple rows may match one event (all matching commands run). `HostScripts: []` disables the feature. On first launch, the extension may add default entries if the key is missing ; replace them with your own commands.

**Detection** : Remote-SSH window tracking (including opens outside SSH - Folders). After an editor restart, **no** scripts run for sessions already open.

## All hosts (`*`)

~~~json
"defaults": {
  "HostScripts": [
    { "host": "*", "when": "connect", "command": "bash ~/scripts/remote-sync-pull.sh" },
    { "host": "*", "when": "disconnect", "command": "bash ~/scripts/remote-sync-push.sh" }
  ]
}
~~~

## Host pattern (e.g. `demo-`, `work-` prefixes)

~~~json
"HostScripts": [
  { "host": "demo-*", "when": "connect", "command": "bash ~/scripts/lab-connect.sh" },
  { "host": "work-*", "when": "disconnect", "command": "bash ~/scripts/work-disconnect.sh" }
]
~~~

`host` follows the same rules as `HiddenHosts` or `HostIconColors` patterns : `staging-?` matches one character, `*-prod` a suffix, etc.

## One specific host (exact alias, no wildcard)

`host` must be the SSH config **`Host` alias** (`prod-api`), not `HostName` (`app.example.org`).

~~~json
"HostScripts": [
  { "host": "prod-api", "when": "connect", "command": "bash ~/scripts/hooks/prod-api-on-connect.sh" },
  { "host": "prod-api", "when": "disconnect", "command": "bash ~/scripts/hooks/prod-api-on-disconnect.sh" },
  { "host": "*", "when": "connect", "command": "bash ~/scripts/remote-sync-pull.sh" }
]
~~~

On `prod-api`, **both** `connect` lines run (`*` plus exact alias). For a script **only** on `staging-web`, without global hooks : remove or adjust the `host: "*"` entry.

Production-only minimal example :

~~~json
"HostScripts": [
  { "host": "staging-web", "when": "connect", "command": "~/bin/open-staging-tunnel.sh" },
  { "host": "staging-web", "when": "disconnect", "command": "~/bin/close-staging-tunnel.sh" }
]
~~~

## Local `.sh` file

| Case | Example `command` |
| --- | --- |
| Executable script (`chmod +x`) | `~/bin/after-remote-connect.sh` or `/home/user/scripts/hook.sh` |
| Not executable | `bash ~/scripts/after-remote-connect.sh` |
| Arguments | `bash ~/scripts/log-connect.sh prod-api` |
| Path with spaces | `bash '/home/user/My Scripts/hook.sh'` |
| `PATH` command | `remote-backup-pull` (script or symlink on your `PATH`) |

`~/...` paths are expanded by your local shell. The extension does not inject the SSH host name automatically ; use one entry per alias, a `host` pattern, or set variables in the `command` line.

## See also

- [configuration.en.md](configuration.en.md) — `defaults` table
- [examples/ssh-folders.example.json](../examples/ssh-folders.example.json)