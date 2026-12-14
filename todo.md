# Bug

- Le filtrage couleur sur host ex: HEIG-Calc-02 avec Label RAD-Calc-02 garde les couleur de HEIG* cela ne devrait pas être le cas, les couleurs sont celles affichées (label) et non la source quie st simplement le lien vers le composant ssh.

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

- LastHosts dans le JSON pour les host en bas de liste (Sur filtrage ex: "RAD-")

# Tri

# Color
