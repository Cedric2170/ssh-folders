import * as vscode from "vscode";

export class ActionItem extends vscode.TreeItem {
  constructor(
    label: string,
    commandId: string,
    icon: string,
    tooltip: string
  ) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.command = {
      command: commandId,
      title: label,
    };
    this.iconPath = new vscode.ThemeIcon(icon);
    this.tooltip = tooltip;
    this.contextValue = "sshFoldersAction";
  }
}

export class ActionsTreeProvider
  implements vscode.TreeDataProvider<ActionItem>
{
  getTreeItem(element: ActionItem): vscode.TreeItem {
    return element;
  }

  getChildren(): ActionItem[] {
    return [
      new ActionItem(
        vscode.l10n.t("Scan a folder"),
        "sshFolders.scanFolder",
        "search",
        vscode.l10n.t(
          "List immediate subfolders and add the missing ones to ssh-folders.json."
        )
      ),
      new ActionItem(
        vscode.l10n.t("Tidy JSON"),
        "sshFolders.tidyJson",
        "list-ordered",
        vscode.l10n.t(
          "Reorder defaults by category, hosts alphabetically, and folders alphabetically. Filter order is kept."
        )
      ),
    ];
  }
}
