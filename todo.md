# Bug

- [x] « Open in current window » sans hôte connecté : alerte au lieu du dialogue de création de répertoire.

# Modifications
- dans le ssh-folder.json pour les host "Local"
  - il faut passer de la mise en forme actuelle à une mise en forme par host.
  Exemple:

      "VirtualHost": "Re1" [
        {
          "path": "~/Documents/Cursor/Folder6",
          "label": "Folder6"
        },
        {
          "path": "~/Documents/Folder7",
          "label": "Folder7"
        }
      ]
      "VirtualHost": "Rep2" [
        {
          "path": "~/Documents/Cursor/folder",
          "label": "folder"
        },
        {
          "path": "~/Documents/Cursor/Projects/Folder4",
          "label": "Folder4"
        }
      ]
    - Il faut bien faire attention que la liste doit toujours être convertir dans le nouveau format si elle à l'ancienne architecture (laisser un fichier ssh-folder.json.architecture.bak en cas de problèmes) Ce fichiers sera automatiquement effacé à la version 5. 

# Fonctionnalités

- [x] Libellé d'hôte dans `folders` distinct de l'alias SSH via `Source` ; complément automatique de `Source` au chargement.
- il faut une méthode pour faire un Scan automatique d'un folder distant, par exemple, le folder "Projetcs" distant à pleins de dossiers, il faut remonter cette liste de dossiers dans la json comme folders du serveur concerné.
  - Attention, ne pas prendre en compte les ArchiveParents.
  - Pour les ArchiveParents, mettre uniquement le dossier ArchiveParents, par exemple mettre uniquement "_old"

# Tri

# Color

- [x] Filtres `IconColorFilters` dossier : champ `label` (motif sur le `label` de l'entrée), `path` optionnel (chemin complet ; absent = tout chemin). Migration auto `{ "path": "nom" }` → `{ "label": "nom" }` + `ssh-folders.json.icon-color-filters.bak` à la première charge hors mode dev.