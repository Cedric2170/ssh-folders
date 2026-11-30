# Scripts à la connexion / déconnexion (`HostScripts`)

[English](hostScripts.en.md)

Référence : [configuration](configuration.fr.md) · schéma `defaults.HostScripts` dans `ssh-folders.json`.

Les entrées `defaults.HostScripts` lancent des **commandes shell sur le poste de base** (là où Cursor / VS Code tourne), quand une fenêtre **Remote-SSH** s’ouvre ou se ferme. Ce n’est **pas** exécuté sur le serveur distant.

| Champ | Rôle |
| --- | --- |
| `host` | Alias `Host` SSH (comme dans `~/.ssh/config`), **exact** ou **motif** (`*`, `?`, sans casse). |
| `when` | `connect` : première fenêtre ouverte pour cet hôte · `disconnect` : dernière fenêtre fermée pour cet hôte. |
| `command` | Ligne shell locale (`shell: true`), en arrière-plan. |

Plusieurs lignes peuvent correspondre au même événement (toutes sont exécutées). `HostScripts: []` désactive la fonction. Au premier lancement, l’extension peut ajouter des entrées par défaut si la clé est absente ; remplacez-les par vos commandes.

**Détection** : suivi des fenêtres Remote-SSH (y compris si vous n’ouvrez pas via SSH - Folders). Au redémarrage de l’éditeur, **aucun** script sur les sessions déjà ouvertes.

## Tous les hôtes (`*`)

~~~json
"defaults": {
  "HostScripts": [
    { "host": "*", "when": "connect", "command": "bash ~/scripts/remote-sync-pull.sh" },
    { "host": "*", "when": "disconnect", "command": "bash ~/scripts/remote-sync-push.sh" }
  ]
}
~~~

## Filtre par motif (ex. préfixes `demo-`, `work-`)

~~~json
"HostScripts": [
  { "host": "demo-*", "when": "connect", "command": "bash ~/scripts/lab-connect.sh" },
  { "host": "work-*", "when": "disconnect", "command": "bash ~/scripts/work-disconnect.sh" }
]
~~~

`host` suit les mêmes règles que `HiddenHosts` ou les motifs de `HostIconColors` : `staging-?` matche un caractère, `*-prod` un suffixe, etc.

## Un seul hôte précis (alias exact, pas de joker)

Le `host` doit être l’**alias** du bloc `Host` dans votre config SSH (`prod-api`), pas le `HostName` (`app.example.org`).

~~~json
"HostScripts": [
  { "host": "prod-api", "when": "connect", "command": "bash ~/scripts/hooks/prod-api-on-connect.sh" },
  { "host": "prod-api", "when": "disconnect", "command": "bash ~/scripts/hooks/prod-api-on-disconnect.sh" },
  { "host": "*", "when": "connect", "command": "bash ~/scripts/remote-sync-pull.sh" }
]
~~~

Sur `prod-api`, **les deux** lignes `connect` s’exécutent (motif `*` + alias exact). Pour un script **uniquement** sur `staging-web`, sans déclencher les entrées globales : retirez ou adaptez l’entrée `host: "*"`.

Exemple minimal, production seule :

~~~json
"HostScripts": [
  { "host": "staging-web", "when": "connect", "command": "~/bin/open-staging-tunnel.sh" },
  { "host": "staging-web", "when": "disconnect", "command": "~/bin/close-staging-tunnel.sh" }
]
~~~

## Fichier `.sh` sur le laptop

| Cas | Exemple `command` |
| --- | --- |
| Script exécutable (`chmod +x`) | `~/bin/after-remote-connect.sh` ou `/home/user/scripts/hook.sh` |
| Sans bit exécutable | `bash ~/scripts/after-remote-connect.sh` |
| Arguments | `bash ~/scripts/log-connect.sh prod-api` |
| Chemin avec espaces | `bash '/home/user/My Scripts/hook.sh'` |
| Commande du `PATH` | `remote-backup-pull` (script ou lien dans un répertoire du `PATH`) |

Les chemins `~/...` sont développés par le shell du poste de base. L’extension ne transmet pas automatiquement le nom d’hôte en variable d’environnement : utilisez une entrée par alias, un motif `host`, ou une variable que vous fixez dans la ligne `command`.

## Voir aussi

- [configuration.fr.md](configuration.fr.md) — tableau `defaults`
- [examples/ssh-folders.example.json](../examples/ssh-folders.example.json)