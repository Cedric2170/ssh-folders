"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActionsTreeProvider = exports.ActionItem = void 0;
const vscode = __importStar(require("vscode"));
class ActionItem extends vscode.TreeItem {
    constructor(label, commandId, icon, tooltip) {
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
exports.ActionItem = ActionItem;
class ActionsTreeProvider {
    getTreeItem(element) {
        return element;
    }
    getChildren() {
        return [
            new ActionItem(vscode.l10n.t("Scan a folder"), "sshFolders.scanFolder", "search", vscode.l10n.t("List immediate subfolders and add the missing ones to ssh-folders.json.")),
            new ActionItem(vscode.l10n.t("Tidy JSON"), "sshFolders.tidyJson", "list-ordered", vscode.l10n.t("Reorder defaults by category, hosts alphabetically, and folders alphabetically. Filter order is kept.")),
        ];
    }
}
exports.ActionsTreeProvider = ActionsTreeProvider;
//# sourceMappingURL=actionsProvider.js.map