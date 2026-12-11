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
exports.activate = activate;
exports.deactivate = deactivate;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const foldersConfig_1 = require("./foldersConfig");
const folderDisplay_1 = require("./folderDisplay");
const sshConfig_1 = require("./sshConfig");
const treeProvider_1 = require("./treeProvider");
const actionsProvider_1 = require("./actionsProvider");
const folderScan_1 = require("./folderScan");
const projectFolder_1 = require("./projectFolder");
const hostReachability_1 = require("./hostReachability");
const hostScripts_1 = require("./hostScripts");
const openWindows_1 = require("./openWindows");
const recentAccess_1 = require("./recentAccess");
const devMode_1 = require("./devMode");
const connectWarmup_1 = require("./connectWarmup");
/** Dossier local ouvert dans la fenêtre courante, en chemin `~/...` si possible. */
function currentOpenLocalFolderPath() {
    const folder = (vscode.workspace.workspaceFolders ?? []).find((item) => item.uri.scheme === "file");
    if (!folder) {
        return undefined;
    }
    return (0, foldersConfig_1.toTildePath)(folder.uri.fsPath);
}
function isOpenTarget(value) {
    if (!value || typeof value !== "object") {
        return false;
    }
    const item = value;
    if (item.kind === "host" && typeof item.alias === "string") {
        return true;
    }
    if (item.kind === "folder" &&
        typeof item.alias === "string" &&
        typeof item.path === "string") {
        return true;
    }
    return false;
}
function toOpenTarget(item) {
    if (isOpenTarget(item)) {
        return item;
    }
    if (item instanceof treeProvider_1.HostItem) {
        return {
            kind: "host",
            alias: item.alias,
            ...(item.local ? { local: true } : {}),
        };
    }
    if (item instanceof treeProvider_1.FolderItem) {
        return {
            kind: "folder",
            alias: item.alias,
            path: item.path,
            ...(item.local ? { local: true } : {}),
        };
    }
    if (!item || typeof item !== "object") {
        return undefined;
    }
    const rec = item;
    const local = rec.local === true ||
        rec.contextValue === "localHost" ||
        rec.contextValue === "recentLocalHost" ||
        rec.contextValue === "localFolder" ||
        rec.contextValue === "recentLocalFolder";
    if (rec.contextValue === "host" ||
        rec.contextValue === "recentHost" ||
        rec.contextValue === "localHost" ||
        rec.contextValue === "recentLocalHost") {
        if (typeof rec.alias === "string") {
            return {
                kind: "host",
                alias: rec.alias,
                ...(local ? { local: true } : {}),
            };
        }
    }
    if (rec.contextValue === "folder" ||
        rec.contextValue === "recentFolder" ||
        rec.contextValue === "localFolder" ||
        rec.contextValue === "recentLocalFolder") {
        const folderPath = rec.path ?? rec.entry?.path;
        if (typeof rec.alias === "string" && typeof folderPath === "string") {
            return {
                kind: "folder",
                alias: rec.alias,
                path: folderPath,
                ...(local ? { local: true } : {}),
            };
        }
    }
    return undefined;
}
function isRemoteHostLiveInWindow(host) {
    return (vscode.workspace.workspaceFolders ?? []).some((folder) => {
        if (folder.uri.scheme !== "vscode-remote") {
            return false;
        }
        const remoteHost = (0, sshConfig_1.hostFromRemoteAuthority)(folder.uri.authority);
        return remoteHost ? (0, sshConfig_1.sameHost)(remoteHost, host) : false;
    });
}
async function openRemoteHost(alias, newWindow) {
    const host = await (0, sshConfig_1.canonicalHostAlias)(alias);
    const data = await (0, foldersConfig_1.readFoldersFile)();
    const user = await (0, sshConfig_1.sshUserForHost)(host);
    const remotePath = (0, foldersConfig_1.resolveDefaultHostFolder)(data, host, user);
    if (remotePath) {
        return openRemoteFolder(host, remotePath, newWindow, {
            skipFolderCreate: true,
        });
    }
    if (!isRemoteHostLiveInWindow(host) &&
        !(await (0, connectWarmup_1.runConnectWarmupIfNeeded)(host, data))) {
        return undefined;
    }
    await (0, recentAccess_1.recordAccess)({ kind: "host", alias: host });
    return vscode.commands.executeCommand("vscode.newWindow", {
        remoteAuthority: (0, sshConfig_1.sshRemoteAuthority)(host),
        reuseWindow: !newWindow,
    });
}
async function openRemoteFolder(alias, remotePath, newWindow, options) {
    const host = await (0, sshConfig_1.canonicalHostAlias)(alias);
    const data = await (0, foldersConfig_1.readFoldersFile)();
    if (!newWindow && !isRemoteHostLiveInWindow(host)) {
        void vscode.window.showWarningMessage(vscode.l10n.t('Host "{0}" is not connected in this window. Connect with Remote-SSH first, or use Open in new window.', host));
        return undefined;
    }
    const liveAuthority = vscode.workspace.workspaceFolders?.find((folder) => {
        if (folder.uri.scheme !== "vscode-remote") {
            return false;
        }
        const remoteHost = (0, sshConfig_1.hostFromRemoteAuthority)(folder.uri.authority);
        return remoteHost ? (0, sshConfig_1.sameHost)(remoteHost, host) : false;
    })?.uri.authority;
    if (!liveAuthority && !(await (0, connectWarmup_1.runConnectWarmupIfNeeded)(host, data))) {
        return undefined;
    }
    if (!options?.skipFolderCreate && liveAuthority) {
        const created = await (0, projectFolder_1.confirmAndCreateProjectFolder)({
            alias: host,
            folderPath: remotePath,
            local: false,
        });
        if (!created) {
            return undefined;
        }
    }
    await (0, recentAccess_1.recordAccess)({ kind: "folder", alias: host, path: remotePath });
    const uri = vscode.Uri.from({
        scheme: "vscode-remote",
        authority: liveAuthority ?? (0, sshConfig_1.sshRemoteAuthority)(host),
        path: remotePath,
    });
    return vscode.commands.executeCommand("vscode.openFolder", uri, {
        forceNewWindow: newWindow,
        forceReuseWindow: !newWindow,
    });
}
async function openLocalHost(alias) {
    await (0, recentAccess_1.recordAccess)({ kind: "host", alias, local: true });
    void vscode.window.showInformationMessage(vscode.l10n.t('SSH - Folders: open a folder under "{0}" (local group).', alias));
    return undefined;
}
async function openLocalFolder(alias, localPath, newWindow) {
    const folderPath = (0, foldersConfig_1.assertLocalPath)(localPath);
    const created = await (0, projectFolder_1.confirmAndCreateProjectFolder)({
        alias,
        folderPath,
        local: true,
    });
    if (!created) {
        return undefined;
    }
    await (0, recentAccess_1.recordAccess)({
        kind: "folder",
        alias,
        path: folderPath,
        local: true,
    });
    const uri = vscode.Uri.file((0, foldersConfig_1.expandLocalPath)(folderPath));
    return vscode.commands.executeCommand("vscode.openFolder", uri, {
        forceNewWindow: newWindow,
        forceReuseWindow: !newWindow,
    });
}
async function openTreeItem(item, newWindow) {
    const target = toOpenTarget(item);
    if (!target) {
        return undefined;
    }
    try {
        if (target.local) {
            if (target.kind === "host") {
                return await openLocalHost(target.alias);
            }
            if (target.path) {
                return await openLocalFolder(target.alias, target.path, newWindow);
            }
            return undefined;
        }
        if (target.kind === "host") {
            return await openRemoteHost(target.alias, newWindow);
        }
        if (target.path) {
            return await openRemoteFolder(target.alias, target.path, newWindow);
        }
    }
    catch (error) {
        void vscode.window.showErrorMessage(vscode.l10n.t("SSH - Folders: {0}", error.message));
    }
    return undefined;
}
/** Parcourt les dossiers locaux à partir de ~/ ; conserve ~ dans le chemin choisi. */
async function pickLocalFolderPath(virtualHost) {
    const picker = vscode.window.createQuickPick();
    picker.title = vscode.l10n.t("Add a local folder — {0}", virtualHost);
    picker.placeholder = vscode.l10n.t("Choose a folder, navigate with Enter, or type a path (~/...)");
    picker.ignoreFocusOut = true;
    picker.matchOnDescription = true;
    let current = currentOpenLocalFolderPath() ?? "~";
    const refresh = async () => {
        picker.busy = true;
        const display = current === "~" ? "~" : current.replace(/\/+$/, "");
        picker.title = vscode.l10n.t("Add a local folder — {0}  ·  {1}", virtualHost, display);
        const absolute = (0, foldersConfig_1.expandLocalPath)(display);
        const home = (0, foldersConfig_1.expandLocalPath)("~");
        const subdirs = await (0, foldersConfig_1.listLocalSubdirectories)(display);
        const items = [
            {
                action: "use",
                label: vscode.l10n.t("$(check) Use this folder"),
                description: display,
                target: display,
                alwaysShow: true,
            },
        ];
        const parentAbs = path.dirname(absolute);
        if (path.normalize(absolute) !== path.normalize(home)) {
            items.push({
                action: "up",
                label: "$(arrow-up) ..",
                description: (0, foldersConfig_1.toTildePath)(parentAbs),
                target: (0, foldersConfig_1.toTildePath)(parentAbs),
                alwaysShow: true,
            });
        }
        for (const name of subdirs) {
            const child = (0, foldersConfig_1.toTildePath)(path.join(absolute, name));
            items.push({
                action: "dir",
                label: `$(folder) ${name}`,
                description: child,
                target: child,
            });
        }
        picker.items = items;
        picker.activeItems = items.slice(0, 1);
        picker.busy = false;
    };
    await refresh();
    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) {
                return;
            }
            settled = true;
            picker.dispose();
            resolve(value);
        };
        picker.onDidAccept(() => {
            void (async () => {
                const typed = picker.value.trim();
                if (typed) {
                    try {
                        const normalized = (0, foldersConfig_1.assertLocalPath)(typed);
                        const abs = (0, foldersConfig_1.expandLocalPath)(normalized);
                        try {
                            const stat = await fs.stat(abs);
                            if (!stat.isDirectory()) {
                                void vscode.window.showWarningMessage(vscode.l10n.t("This path is not a folder."));
                                return;
                            }
                        }
                        catch (error) {
                            const err = error;
                            if (err.code !== "ENOENT") {
                                void vscode.window.showWarningMessage(err.message || String(error));
                                return;
                            }
                            // Absent : création feuille proposée plus bas (confirmAndCreateProjectFolder).
                        }
                        finish((0, foldersConfig_1.toTildePath)(normalized));
                    }
                    catch (error) {
                        void vscode.window.showWarningMessage(error.message);
                    }
                    return;
                }
                const selected = picker.selectedItems[0] ?? picker.activeItems[0];
                if (!selected) {
                    return;
                }
                if (selected.action === "use") {
                    finish(selected.target);
                    return;
                }
                current = selected.target;
                picker.value = "";
                await refresh();
            })();
        });
        picker.onDidHide(() => {
            finish(undefined);
        });
        picker.show();
    });
}
async function pickHost(preferred) {
    const listed = await (0, sshConfig_1.listHostAliases)();
    const data = await (0, foldersConfig_1.readFoldersFile)().catch(() => undefined);
    const visibleSsh = (0, foldersConfig_1.visibleHostAliases)(listed, data);
    const visibleLocal = (0, foldersConfig_1.visibleHostAliases)((0, foldersConfig_1.localVirtualHosts)(data), data);
    const sshAliases = (0, foldersConfig_1.sortAlphabetical)(data)
        ? (0, folderDisplay_1.sortHostAliases)(visibleSsh)
        : visibleSsh;
    const localAliases = (0, foldersConfig_1.sortAlphabetical)(data)
        ? (0, folderDisplay_1.sortHostAliases)(visibleLocal)
        : visibleLocal;
    if (sshAliases.length === 0 && localAliases.length === 0) {
        void vscode.window.showWarningMessage(listed.length === 0 && localAliases.length === 0
            ? vscode.l10n.t("No SSH host or local group. Add a VirtualHost in local[] or an SSH Host.")
            : vscode.l10n.t("All hosts are hidden (defaults.HiddenHosts)."));
        return undefined;
    }
    const sshItems = sshAliases.map((alias) => {
        const label = (0, foldersConfig_1.hostDisplayLabel)(data, alias);
        return {
            label,
            alias,
            description: label === alias || label.toLowerCase() === alias.toLowerCase()
                ? "SSH"
                : alias,
            local: false,
        };
    });
    if ((0, foldersConfig_1.sortAlphabetical)(data)) {
        sshItems.sort((a, b) => a.label.localeCompare(b.label, "fr", { sensitivity: "base", numeric: true }));
    }
    const items = [
        ...sshItems,
        ...localAliases.map((label) => ({
            label,
            alias: label,
            description: "Local",
            local: true,
        })),
    ];
    const prefillAlias = preferred?.alias?.trim() || (0, sshConfig_1.currentSshHost)() || "";
    const prefillLocal = preferred?.local === true;
    const picker = vscode.window.createQuickPick();
    picker.title = vscode.l10n.t("SSH - Folders");
    picker.placeholder = vscode.l10n.t("SSH host or local group (VirtualHost) — type freely for a new local group");
    picker.items = items;
    picker.ignoreFocusOut = true;
    const match = prefillAlias
        ? picker.items.find((item) => ((0, sshConfig_1.sameHost)(item.alias, prefillAlias) ||
            (0, sshConfig_1.sameHost)(item.label, prefillAlias)) &&
            item.local === prefillLocal) ??
            picker.items.find((item) => (0, sshConfig_1.sameHost)(item.alias, prefillAlias) ||
                (0, sshConfig_1.sameHost)(item.label, prefillAlias))
        : undefined;
    if (match) {
        picker.activeItems = [match];
    }
    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) {
                return;
            }
            settled = true;
            picker.dispose();
            resolve(value);
        };
        picker.onDidAccept(() => {
            const selected = picker.selectedItems[0] ?? picker.activeItems[0];
            const typed = picker.value.trim();
            if (selected &&
                (!typed ||
                    (0, sshConfig_1.sameHost)(selected.label, typed) ||
                    (0, sshConfig_1.sameHost)(selected.alias, typed))) {
                finish({ alias: selected.alias, local: selected.local });
                return;
            }
            if (!typed) {
                finish(undefined);
                return;
            }
            const typedMatch = items.find((item) => (0, sshConfig_1.sameHost)(item.label, typed) || (0, sshConfig_1.sameHost)(item.alias, typed));
            if (typedMatch) {
                finish({ alias: typedMatch.alias, local: typedMatch.local });
                return;
            }
            // Nouveau nom : groupe local (VirtualHost), pas un Host SSH inventé.
            finish({ alias: typed, local: true });
        });
        picker.onDidHide(() => {
            finish(undefined);
        });
        picker.show();
    });
}
async function openTextFile(filePath) {
    const document = await vscode.workspace.openTextDocument(vscode.Uri.file(filePath));
    await vscode.window.showTextDocument(document);
}
/** Ferme les onglets du bac à sable exemples, souvent restaurés hors mode sandbox. */
async function closeSandboxEditors(context) {
    if ((0, devMode_1.isDevMode)()) {
        return;
    }
    const sandboxRoot = path.join(context.globalStorageUri.fsPath, "ssh-folders-dev");
    const toClose = [];
    for (const group of vscode.window.tabGroups.all) {
        for (const tab of group.tabs) {
            const input = tab.input;
            if (!(input instanceof vscode.TabInputText)) {
                continue;
            }
            if (input.uri.scheme !== "file") {
                continue;
            }
            const filePath = input.uri.fsPath;
            if (filePath === sandboxRoot ||
                filePath.startsWith(`${sandboxRoot}${path.sep}`)) {
                toClose.push(tab);
            }
        }
    }
    if (toClose.length > 0) {
        await vscode.window.tabGroups.close(toClose);
    }
}
let activationDisposables;
let activationInFlight;
/**
 * Copie VSIX + F5 dans la même fenêtre EDH : une seule instance enregistre la vue.
 * La copie Marketplace (Production) se retire si une autre copie du même id est
 * déjà là, ou après un court délai (laisse l'instance Development s'enregistrer).
 */
function hasPeerExtension(context) {
    const { id, extensionPath } = context.extension;
    return vscode.extensions.all.some((ext) => ext.id === id && ext.extensionPath !== extensionPath);
}
async function activate(context) {
    if (context.extensionMode !== vscode.ExtensionMode.Development) {
        // Toujours attendre : en EDH la copie Development arrive juste après.
        // Sans délai, le VSIX enregistre createTreeView en premier → panneau noir.
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (hasPeerExtension(context)) {
            return;
        }
    }
    if (activationInFlight) {
        await activationInFlight;
        return;
    }
    activationInFlight = activateOnce(context).finally(() => {
        activationInFlight = undefined;
    });
    await activationInFlight;
}
async function activateOnce(context) {
    activationDisposables?.forEach((d) => d.dispose());
    activationDisposables = [];
    const push = (...disposables) => {
        for (const d of disposables) {
            activationDisposables.push(d);
            context.subscriptions.push(d);
        }
    };
    // Enregistrer la TreeView avant tout await long : sinon le conteneur
    // d’activité reste noir (pas de provider) jusqu’à un changement d’onglet.
    (0, devMode_1.initDevMode)(context);
    if ((0, devMode_1.isDevMode)()) {
        (0, foldersConfig_1.invalidateFoldersCache)();
        (0, treeProvider_1.holdViewMode)();
    }
    else {
        (0, treeProvider_1.releaseViewMode)();
    }
    (0, sshConfig_1.initHostCache)(context.globalState);
    const initialMode = (0, treeProvider_1.getViewMode)();
    await vscode.commands.executeCommand("setContext", "sshFolders.view", initialMode);
    const treeProvider = new treeProvider_1.SshFoldersTreeProvider();
    const treeView = vscode.window.createTreeView("sshFolders", {
        treeDataProvider: treeProvider,
        showCollapseAll: true,
    });
    const actionsView = vscode.window.createTreeView("sshFoldersActions", {
        treeDataProvider: new actionsProvider_1.ActionsTreeProvider(),
    });
    treeView.title = (0, treeProvider_1.viewTitle)(initialMode);
    (0, recentAccess_1.initRecentAccess)(context.globalState, () => treeProvider.refresh(), (0, devMode_1.isDevMode)());
    const applyViewMode = (mode) => {
        void vscode.commands.executeCommand("setContext", "sshFolders.view", mode);
        treeView.title = (0, treeProvider_1.viewTitle)(mode);
        treeProvider.refresh();
    };
    let refreshTimer;
    const refresh = () => {
        if (refreshTimer) {
            clearTimeout(refreshTimer);
        }
        refreshTimer = setTimeout(() => {
            applyViewMode((0, treeProvider_1.getViewMode)());
        }, 50);
    };
    let hostsLoading = true;
    const loadingLabel = vscode.l10n.t("Loading…");
    /** Message TreeView + refresh (visible même si le ListView a un viewport 0x0). */
    const showLoadingMessage = () => {
        hostsLoading = true;
        treeView.message = loadingLabel;
        treeProvider.refresh();
    };
    const clearLoadingMessage = () => {
        hostsLoading = false;
        treeView.message = undefined;
        treeProvider.refresh();
    };
    /** Force ListView layout (blank panel on first open in EDH). */
    const forceTreePaint = () => {
        treeProvider.refresh();
        if (hostsLoading) {
            treeView.message = loadingLabel;
            return;
        }
        treeView.message = " ";
        setTimeout(() => {
            treeView.message = undefined;
        }, 0);
    };
    const visibility = treeView.onDidChangeVisibility((event) => {
        if (event.visible) {
            forceTreePaint();
        }
    });
    showLoadingMessage();
    // Cache globalState déjà restauré → sortir de « Loading… » tout de suite.
    if ((0, sshConfig_1.cachedHostAliases)() !== undefined) {
        treeProvider.markHostsReady();
        clearLoadingMessage();
    }
    setTimeout(forceTreePaint, 0);
    if (treeView.visible) {
        setTimeout(forceTreePaint, 50);
    }
    void (async () => {
        if ((0, devMode_1.isDevMode)()) {
            try {
                await (0, devMode_1.prepareDevSandbox)(context);
                (0, foldersConfig_1.invalidateFoldersCache)();
            }
            catch (error) {
                void vscode.window.showErrorMessage(vscode.l10n.t("SSH - Folders: dev mode unavailable ({0}). Personal files are not used.", error.message));
            }
        }
        else {
            await closeSandboxEditors(context);
        }
        try {
            await (0, foldersConfig_1.ensureFoldersFile)();
        }
        catch {
            // Copie impossible : la vue s'affiche avec les hôtes SSH déjà connus.
        }
        await Promise.all([
            (0, sshConfig_1.reloadHostAliases)(),
            (0, foldersConfig_1.readFoldersFile)().catch(() => undefined),
        ]);
        // Valide / rafraîchit (fast-path si stamps persistés encore frais).
        treeProvider.markHostsReady();
        clearLoadingMessage();
        forceTreePaint();
    })();
    async function setViewMode(mode) {
        if ((0, devMode_1.isDevMode)()) {
            (0, treeProvider_1.rememberViewMode)(mode);
            applyViewMode(mode);
            return;
        }
        await vscode.workspace
            .getConfiguration("sshFolders")
            .update("view", mode, vscode.ConfigurationTarget.Global);
        applyViewMode(mode);
    }
    async function pickScanRoot(alias, local) {
        const data = await (0, foldersConfig_1.readFoldersFile)();
        const entries = local
            ? (0, foldersConfig_1.localFoldersForHost)(data, alias)
            : (0, foldersConfig_1.foldersForHost)(data, alias);
        const items = entries.map((entry) => ({
            label: (0, foldersConfig_1.folderLabel)(entry),
            description: entry.path,
            folderPath: entry.path,
        }));
        items.push({
            label: vscode.l10n.t("Other path…"),
            other: true,
        });
        const picked = await vscode.window.showQuickPick(items, {
            title: vscode.l10n.t("Folder to scan — {0}", (0, foldersConfig_1.hostDisplayLabel)(data, alias, local)),
            placeHolder: vscode.l10n.t("Choose a registered folder, or another path"),
        });
        if (!picked) {
            return undefined;
        }
        if (!picked.other && picked.folderPath) {
            return picked.folderPath;
        }
        if (local) {
            const chosen = await vscode.window.showOpenDialog({
                canSelectFiles: false,
                canSelectFolders: true,
                canSelectMany: false,
                defaultUri: vscode.Uri.file((0, foldersConfig_1.expandLocalPath)("~/Documents")),
                openLabel: vscode.l10n.t("Scan this folder"),
                title: vscode.l10n.t("Folder to scan — {0}", (0, foldersConfig_1.hostDisplayLabel)(data, alias, true)),
            });
            if (!chosen?.[0]) {
                return undefined;
            }
            return (0, foldersConfig_1.toTildePath)(chosen[0].fsPath);
        }
        const fallback = (0, foldersConfig_1.defaultFolderPath)(data) || "/";
        const typed = await vscode.window.showInputBox({
            title: vscode.l10n.t("Folder to scan — {0}", (0, foldersConfig_1.hostDisplayLabel)(data, alias, local)),
            prompt: local
                ? vscode.l10n.t("Local path to scan (absolute or ~/...)")
                : vscode.l10n.t("Absolute POSIX path to scan"),
            value: fallback,
            validateInput: (value) => {
                try {
                    if (local) {
                        (0, foldersConfig_1.assertLocalPath)(value);
                    }
                    else {
                        (0, foldersConfig_1.assertRemotePath)(value);
                    }
                    return undefined;
                }
                catch (error) {
                    return error.message;
                }
            },
        });
        if (!typed) {
            return undefined;
        }
        return local ? (0, foldersConfig_1.assertLocalPath)(typed) : (0, foldersConfig_1.assertRemotePath)(typed);
    }
    async function pickScanHost() {
        const listed = await (0, sshConfig_1.listHostAliases)();
        const data = await (0, foldersConfig_1.readFoldersFile)().catch(() => undefined);
        const visibleSsh = (0, foldersConfig_1.visibleHostAliases)(listed, data);
        const visibleLocal = (0, foldersConfig_1.visibleHostAliases)((0, foldersConfig_1.localVirtualHosts)(data), data);
        const sshAliases = (0, foldersConfig_1.sortAlphabetical)(data)
            ? (0, folderDisplay_1.sortHostAliases)(visibleSsh)
            : visibleSsh;
        const localAliases = (0, foldersConfig_1.sortAlphabetical)(data)
            ? (0, folderDisplay_1.sortHostAliases)(visibleLocal)
            : visibleLocal;
        const items = [
            ...localAliases.map((label) => ({
                label,
                alias: label,
                description: vscode.l10n.t("Local"),
                local: true,
            })),
            ...sshAliases.map((alias) => {
                const label = (0, foldersConfig_1.hostDisplayLabel)(data, alias);
                return {
                    label,
                    alias,
                    description: label === alias || label.toLowerCase() === alias.toLowerCase()
                        ? "SSH"
                        : alias,
                    local: false,
                };
            }),
        ];
        if (items.length === 0) {
            void vscode.window.showWarningMessage(vscode.l10n.t("No SSH host or local group. Add a VirtualHost in local[] or an SSH Host."));
            return undefined;
        }
        const picked = await vscode.window.showQuickPick(items, {
            title: vscode.l10n.t("Scan a folder"),
            placeHolder: vscode.l10n.t("Local group or SSH host whose folder should be scanned"),
            matchOnDescription: true,
        });
        if (!picked) {
            return undefined;
        }
        return { alias: picked.alias, local: picked.local };
    }
    async function scanFolder() {
        const picked = await pickScanHost();
        if (!picked) {
            return;
        }
        const { alias, local } = picked;
        const root = await pickScanRoot(alias, local);
        if (!root) {
            return;
        }
        try {
            let names = [];
            if (local) {
                if (!(await (0, projectFolder_1.localDirExists)(root))) {
                    throw new Error(vscode.l10n.t("Local folder not found: {0}", root));
                }
                names = (0, folderScan_1.scanChildNames)(await (0, foldersConfig_1.listLocalSubdirectories)(root));
            }
            else {
                const scanData = await (0, foldersConfig_1.readFoldersFile)();
                if ((0, foldersConfig_1.connectWarmupEnabled)(scanData, alias)) {
                    if (!(await (0, connectWarmup_1.runConnectWarmupIfNeeded)(alias, scanData))) {
                        return;
                    }
                }
                else if (!(await (0, hostReachability_1.ensureHostReachableByPing)(alias))) {
                    return;
                }
                const command = (0, folderScan_1.remoteListCommand)(root, projectFolder_1.shellSingleQuote);
                let listed = await (0, projectFolder_1.sshCapture)(alias, command);
                if (listed.code !== 0) {
                    const { delayMs } = (0, foldersConfig_1.connectWarmupOptions)(scanData);
                    await new Promise((resolve) => setTimeout(resolve, delayMs));
                    listed = await (0, projectFolder_1.sshCapture)(alias, command);
                }
                if (listed.code !== 0) {
                    throw new Error(vscode.l10n.t("Could not scan folder {0} on {1}.{2}", root, alias, listed.stderr ? ` ${listed.stderr}` : ""));
                }
                names = (0, folderScan_1.namesFromFindOutput)(root, listed.stdout);
            }
            const data = await (0, foldersConfig_1.readFoldersFile)();
            const existing = local
                ? (0, foldersConfig_1.localFoldersForHost)(data, alias).map((entry) => entry.path)
                : (0, foldersConfig_1.foldersForHost)(data, alias).map((entry) => entry.path);
            const missing = names
                .map((name) => ({
                name,
                path: local ? (0, folderScan_1.localChildPath)(root, name) : (0, folderScan_1.remoteChildPath)(root, name),
            }))
                .filter((item) => !existing.some((known) => (0, folderScan_1.sameScanPath)(known, item.path, local)));
            if (missing.length === 0) {
                void vscode.window.showInformationMessage(vscode.l10n.t("No new folder to add from {0}.", root));
                return;
            }
            const addLabel = vscode.l10n.t("Add");
            const preview = missing
                .slice(0, 12)
                .map((item) => item.name)
                .join(", ");
            const extra = missing.length > 12
                ? vscode.l10n.t(" and {0} more", String(missing.length - 12))
                : "";
            const choice = await vscode.window.showInformationMessage(vscode.l10n.t("Add {0} folder(s) from {1}? {2}{3}", String(missing.length), root, preview, extra), { modal: true }, addLabel);
            if (choice !== addLabel) {
                return;
            }
            const added = local
                ? await (0, foldersConfig_1.addLocalFolderEntries)(alias, missing.map((item) => ({
                    VirtualHost: alias,
                    path: item.path,
                    label: item.name,
                })))
                : await (0, foldersConfig_1.addFolderEntries)(alias, missing.map((item) => ({
                    path: item.path,
                    label: item.name,
                })));
            refresh();
            void vscode.window.showInformationMessage(vscode.l10n.t("Added {0} folder(s) from {1}.", String(added), root));
        }
        catch (error) {
            void vscode.window.showErrorMessage(error.message);
        }
    }
    async function addFolder(item) {
        const fromTree = item instanceof treeProvider_1.HostItem
            ? { alias: item.alias, local: item.local }
            : undefined;
        const picked = fromTree ?? (await pickHost());
        if (!picked) {
            return;
        }
        const { alias, local } = picked;
        if (local) {
            const localPath = await pickLocalFolderPath(alias);
            if (!localPath) {
                return;
            }
            const folderPath = (0, foldersConfig_1.assertLocalPath)(localPath);
            const created = await (0, projectFolder_1.confirmAndCreateProjectFolder)({
                alias,
                folderPath,
                local: true,
            });
            if (!created) {
                return;
            }
            const suggestedLabel = (0, foldersConfig_1.folderLabel)({ path: folderPath });
            const label = await vscode.window.showInputBox({
                title: vscode.l10n.t("Label — {0}", alias),
                prompt: vscode.l10n.t("Display label (optional)"),
                placeHolder: "Projets",
                value: suggestedLabel,
            });
            if (label === undefined) {
                return;
            }
            try {
                await (0, foldersConfig_1.addLocalFolderEntry)({
                    VirtualHost: alias,
                    path: folderPath,
                    ...(label.trim() ? { label: label.trim() } : {}),
                });
                refresh();
            }
            catch (error) {
                void vscode.window.showErrorMessage(error.message);
            }
            return;
        }
        const data = await (0, foldersConfig_1.readFoldersFile)();
        const defaultFolder = (0, foldersConfig_1.defaultFolderPath)(data);
        const openPath = (0, sshConfig_1.activeRemotePathForHost)(alias) ?? (0, openWindows_1.openRemotePathForHost)(alias);
        const knownPaths = (0, foldersConfig_1.foldersForHost)(data, alias).map((entry) => entry.path);
        const prefillPath = (0, sshConfig_1.suggestedRemoteAddPath)(defaultFolder, openPath, knownPaths);
        const remotePath = await vscode.window.showInputBox({
            title: vscode.l10n.t("Add a folder — {0}", (0, foldersConfig_1.hostDisplayLabel)(data, alias)),
            prompt: vscode.l10n.t("Absolute POSIX path on the remote host (freely editable)"),
            placeHolder: prefillPath || defaultFolder || "/home/utilisateur/projet",
            value: prefillPath,
            // Sélectionne toute la proposition pour la remplacer facilement.
            valueSelection: prefillPath ? [0, prefillPath.length] : undefined,
            validateInput: (value) => {
                try {
                    (0, foldersConfig_1.assertRemotePath)(value);
                    return undefined;
                }
                catch (error) {
                    return error.message;
                }
            },
        });
        if (!remotePath) {
            return;
        }
        const folderPath = (0, foldersConfig_1.assertRemotePath)(remotePath);
        const created = await (0, projectFolder_1.confirmAndCreateProjectFolder)({
            alias,
            folderPath,
            local: false,
        });
        if (!created) {
            return;
        }
        const suggestedLabel = (0, foldersConfig_1.labelFromDefaultFolder)(folderPath, defaultFolder);
        const label = await vscode.window.showInputBox({
            title: vscode.l10n.t("Label — {0}", (0, foldersConfig_1.hostDisplayLabel)(data, alias)),
            prompt: vscode.l10n.t("Display label (optional)"),
            placeHolder: "projet-api",
            value: suggestedLabel,
        });
        if (label === undefined) {
            return;
        }
        try {
            await (0, foldersConfig_1.addFolderEntry)(alias, {
                path: folderPath,
                ...(label.trim() ? { label: label.trim() } : {}),
            });
            refresh();
        }
        catch (error) {
            void vscode.window.showErrorMessage(error.message);
        }
    }
    async function renameFolder(item) {
        if (!(item instanceof treeProvider_1.FolderItem)) {
            return;
        }
        const label = await vscode.window.showInputBox({
            title: vscode.l10n.t("Rename folder"),
            value: item.label?.toString() ?? "",
            prompt: vscode.l10n.t("New label (empty = folder name)"),
        });
        if (label === undefined) {
            return;
        }
        try {
            if (item.local) {
                await (0, foldersConfig_1.renameLocalFolderEntry)(item.alias, item.entry.path, label);
            }
            else {
                await (0, foldersConfig_1.renameFolderEntry)(item.alias, item.entry.path, label);
            }
            refresh();
        }
        catch (error) {
            void vscode.window.showErrorMessage(error.message);
        }
    }
    async function removeFolder(item) {
        if (!(item instanceof treeProvider_1.FolderItem)) {
            return;
        }
        const deleteAction = vscode.l10n.t("Remove");
        const confirmed = await vscode.window.showWarningMessage(vscode.l10n.t('Remove "{0}" ({1})?', String(item.label ?? ""), item.entry.path), { modal: true }, deleteAction);
        if (confirmed !== deleteAction) {
            return;
        }
        try {
            if (item.local) {
                await (0, foldersConfig_1.removeLocalFolderEntry)(item.alias, item.entry.path);
            }
            else {
                await (0, foldersConfig_1.removeFolderEntry)(item.alias, item.entry.path);
            }
            refresh();
        }
        catch (error) {
            void vscode.window.showErrorMessage(error.message);
        }
    }
    push(treeView, visibility, vscode.window.registerFileDecorationProvider(new treeProvider_1.ActiveItemDecorationProvider()), vscode.workspace.onDidChangeWorkspaceFolders(() => {
        treeProvider.refresh();
    }), vscode.window.onDidChangeActiveColorTheme(() => {
        treeProvider.refresh();
    }), (0, openWindows_1.watchOpenWindows)(context, () => treeProvider.refresh(), (connected, disconnected) => (0, hostScripts_1.handleRemoteHostSessionChange)(connected, disconnected)), vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration("sshFolders.view")) {
            refresh();
        }
        if (event.affectsConfiguration("sshFolders.configPath")) {
            (0, foldersConfig_1.invalidateFoldersCache)();
            void (0, foldersConfig_1.readFoldersFile)().then(() => refresh());
        }
        if (event.affectsConfiguration("remote.SSH.configFile")) {
            void (0, sshConfig_1.reloadHostAliases)().then(() => refresh());
        }
    }), vscode.workspace.onDidSaveTextDocument((document) => {
        const saved = document.uri.fsPath;
        if (saved === (0, foldersConfig_1.getFoldersConfigPath)()) {
            (0, foldersConfig_1.invalidateFoldersCache)();
            void (0, foldersConfig_1.readFoldersFile)().then(() => refresh());
        }
        if ((0, sshConfig_1.isCachedSshSource)(saved)) {
            void (0, sshConfig_1.reloadHostAliases)().then(() => refresh());
        }
    }), vscode.commands.registerCommand("sshFolders.refresh", () => {
        (0, foldersConfig_1.invalidateFoldersCache)();
        void Promise.all([
            (0, sshConfig_1.reloadHostAliases)(),
            (0, foldersConfig_1.readFoldersFile)().catch(() => undefined),
        ]).then(() => refresh());
    }), vscode.commands.registerCommand("sshFolders.showByHost", () => setViewMode("byHost")), vscode.commands.registerCommand("sshFolders.showByFolder", () => setViewMode("byFolder")), vscode.commands.registerCommand("sshFolders.showByRecent", () => setViewMode("recent")), vscode.commands.registerCommand("sshFolders.addFolder", addFolder), vscode.commands.registerCommand("sshFolders.scanFolder", () => scanFolder()), vscode.commands.registerCommand("sshFolders.tidyJson", async () => {
        try {
            await (0, foldersConfig_1.tidyFoldersFile)();
            refresh();
            void vscode.window.showInformationMessage(vscode.l10n.t("ssh-folders.json has been tidied."));
        }
        catch (error) {
            void vscode.window.showErrorMessage(error.message);
        }
    }), actionsView, vscode.commands.registerCommand("sshFolders.renameFolder", renameFolder), vscode.commands.registerCommand("sshFolders.removeFolder", removeFolder), vscode.commands.registerCommand("sshFolders.toggleFavorite", async (item) => {
        try {
            if (item instanceof treeProvider_1.HostItem) {
                const next = await (0, foldersConfig_1.toggleHostFavorite)(item.alias);
                refresh();
                void vscode.window.showInformationMessage(next
                    ? vscode.l10n.t("\"{0}\" added to favorites.", item.alias)
                    : vscode.l10n.t("\"{0}\" removed from favorites.", item.alias));
                return;
            }
            if (item instanceof treeProvider_1.FolderItem) {
                const next = item.local
                    ? await (0, foldersConfig_1.toggleLocalFolderFavorite)(item.alias, item.path)
                    : await (0, foldersConfig_1.toggleFolderFavorite)(item.alias, item.path);
                refresh();
                const name = item.label?.toString() ?? item.path;
                void vscode.window.showInformationMessage(next
                    ? vscode.l10n.t("\"{0}\" added to favorites.", name)
                    : vscode.l10n.t("\"{0}\" removed from favorites.", name));
            }
        }
        catch (error) {
            void vscode.window.showErrorMessage(error.message);
        }
    }), vscode.commands.registerCommand("sshFolders.removeRecent", async (item) => {
        const target = toOpenTarget(item);
        if (!target) {
            return;
        }
        await (0, recentAccess_1.removeAccess)(target);
    }), vscode.commands.registerCommand("sshFolders.openInCurrentWindow", (item) => openTreeItem(item, false)), vscode.commands.registerCommand("sshFolders.openInNewWindow", (item) => openTreeItem(item, true)), vscode.commands.registerCommand("sshFolders.openFoldersConfig", async () => {
        const filePath = await (0, foldersConfig_1.ensureFoldersFile)();
        await openTextFile(filePath);
        refresh();
    }), vscode.commands.registerCommand("sshFolders.openSshConfig", async () => {
        try {
            await openTextFile((0, sshConfig_1.getSshConfigPath)());
        }
        catch {
            void vscode.window.showErrorMessage(vscode.l10n.t("SSH config file not found: {0}", (0, sshConfig_1.getSshConfigPath)()));
        }
    }));
}
function deactivate() {
    // Rien à nettoyer hors des disposables enregistrés.
}
//# sourceMappingURL=extension.js.map