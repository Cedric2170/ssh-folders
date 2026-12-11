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
exports.SshFoldersTreeProvider = exports.StatusItem = exports.FolderGroupItem = exports.HostGroupItem = exports.FolderItem = exports.HostItem = exports.ActiveItemDecorationProvider = void 0;
exports.holdViewMode = holdViewMode;
exports.releaseViewMode = releaseViewMode;
exports.rememberViewMode = rememberViewMode;
exports.getViewMode = getViewMode;
exports.viewTitle = viewTitle;
const vscode = __importStar(require("vscode"));
const foldersConfig_1 = require("./foldersConfig");
const folderDisplay_1 = require("./folderDisplay");
const recentAccess_1 = require("./recentAccess");
const sshConfig_1 = require("./sshConfig");
const openWindows_1 = require("./openWindows");
const devMode_1 = require("./devMode");
const iconColors_1 = require("./iconColors");
const ACTIVE_SCHEME = "ssh-folders-active";
const ARCHIVE_SCHEME = "ssh-folders-archive";
const activeColor = new vscode.ThemeColor("sshFolders.activeForeground");
const archiveColor = new vscode.ThemeColor("disabledForeground");
const activeDecorationEmitter = new vscode.EventEmitter();
function refreshActiveDecorations() {
    activeDecorationEmitter.fire(undefined);
}
function isActiveLocalFolder(folderPath) {
    const target = (0, foldersConfig_1.expandLocalPath)(folderPath);
    return (vscode.workspace.workspaceFolders ?? []).some((folder) => folder.uri.scheme === "file" &&
        (0, foldersConfig_1.sameLocalPath)(folder.uri.fsPath, target));
}
function hostIsActive(alias, local) {
    if (local) {
        const data = (0, foldersConfig_1.cachedFoldersFile)();
        return (0, foldersConfig_1.localFoldersForHost)(data, alias).some((entry) => isActiveLocalFolder(entry.path));
    }
    return (0, sshConfig_1.isActiveSshHost)(alias) || (0, openWindows_1.isHostInOpenWindow)(alias);
}
function folderIsActive(alias, folderPath, local) {
    if (local) {
        return isActiveLocalFolder(folderPath);
    }
    return ((0, sshConfig_1.isActiveRemoteFolder)(alias, folderPath) ||
        (0, openWindows_1.isFolderInOpenWindow)(alias, folderPath));
}
function treeItemIcon(iconId, options) {
    if (options.active) {
        return new vscode.ThemeIcon(iconId, activeColor);
    }
    if (options.archive) {
        return new vscode.ThemeIcon(iconId, archiveColor);
    }
    if (options.palette) {
        return new vscode.ThemeIcon(iconId, (0, iconColors_1.themeColorForPalette)(options.palette));
    }
    return new vscode.ThemeIcon(iconId);
}
function activeResource(id) {
    return vscode.Uri.from({
        scheme: ACTIVE_SCHEME,
        path: "/item",
        query: id,
    });
}
function archiveResource(id) {
    return vscode.Uri.from({
        scheme: ARCHIVE_SCHEME,
        path: "/item",
        query: id,
    });
}
class ActiveItemDecorationProvider {
    onDidChangeFileDecorations = activeDecorationEmitter.event;
    provideFileDecoration(uri) {
        if (uri.scheme === ACTIVE_SCHEME) {
            return { color: activeColor };
        }
        if (uri.scheme === ARCHIVE_SCHEME) {
            return { color: archiveColor, tooltip: vscode.l10n.t("Archive") };
        }
        return undefined;
    }
}
exports.ActiveItemDecorationProvider = ActiveItemDecorationProvider;
class HostItem extends vscode.TreeItem {
    alias;
    contextValue;
    kind = "host";
    local;
    favorite;
    constructor(alias, options = {}) {
        const display = (0, foldersConfig_1.hostDisplayLabel)((0, foldersConfig_1.cachedFoldersFile)(), alias, options.local === true);
        super(display, vscode.TreeItemCollapsibleState.Collapsed);
        this.alias = alias;
        this.local = options.local === true;
        this.favorite =
            options.recent !== true && (0, foldersConfig_1.isFavoriteHost)(alias, (0, foldersConfig_1.cachedFoldersFile)());
        const idPrefix = options.idPrefix ?? "";
        if (this.local) {
            this.contextValue = options.recent ? "recentLocalHost" : "localHost";
            this.id = options.recent
                ? `recent:localHost:${alias}`
                : `${idPrefix}localHost:${alias}`;
        }
        else {
            this.contextValue = options.recent ? "recentHost" : "host";
            this.id = options.recent
                ? `recent:host:${alias}`
                : `${idPrefix}host:${alias}`;
        }
        const data = (0, foldersConfig_1.cachedFoldersFile)();
        const active = hostIsActive(alias, this.local);
        const baseIcon = this.local
            ? "device-desktop"
            : this.favorite
                ? "star-full"
                : "server";
        const palette = active ? undefined : (0, iconColors_1.resolveHostIconPalette)(alias, data);
        this.iconPath = treeItemIcon(baseIcon, { active, archive: false, palette });
        this.tooltip =
            options.tooltip ??
                (this.local
                    ? vscode.l10n.t("{0} (local)", alias)
                    : (0, foldersConfig_1.hostDisplayTooltip)(display, alias));
        if (this.favorite) {
            this.tooltip = `${this.tooltip}\n${vscode.l10n.t("Favorite")}`;
        }
        if (active) {
            this.resourceUri = activeResource(this.id);
            this.tooltip = `${this.tooltip}\n${this.local
                ? vscode.l10n.t("Local folder open")
                : vscode.l10n.t("Active connection")}`;
            const activeLabel = this.local
                ? vscode.l10n.t("local open")
                : vscode.l10n.t("active connection");
            this.accessibilityInformation = {
                label: options.description
                    ? vscode.l10n.t("{0}, {1}, {2}", display, options.description, activeLabel)
                    : vscode.l10n.t("{0}, {1}", display, activeLabel),
            };
        }
        if (options.description) {
            this.description = options.description;
            this.collapsibleState = vscode.TreeItemCollapsibleState.None;
            this.command = {
                command: "sshFolders.openInNewWindow",
                title: vscode.l10n.t("Open in new window"),
                arguments: [
                    {
                        kind: "host",
                        alias,
                        ...(this.local ? { local: true } : {}),
                    },
                ],
            };
        }
    }
}
exports.HostItem = HostItem;
class FolderItem extends vscode.TreeItem {
    alias;
    entry;
    contextValue;
    kind = "folder";
    path;
    active;
    archive;
    favorite;
    local;
    /** Sous-dossiers archive imbriqués (ex. contenu de `_old`). */
    nestedChildren;
    constructor(alias, entry, options = {}) {
        const nestedChildren = options.nestedChildren ?? [];
        super(options.title ?? (0, foldersConfig_1.folderLabel)(entry), nestedChildren.length > 0
            ? vscode.TreeItemCollapsibleState.Collapsed
            : vscode.TreeItemCollapsibleState.None);
        this.alias = alias;
        this.entry = entry;
        this.nestedChildren = nestedChildren;
        this.local = options.local === true;
        this.favorite = (0, foldersConfig_1.isFavoriteFolder)(entry);
        const idPrefix = options.idPrefix ?? "";
        if (this.local) {
            this.contextValue = options.recent ? "recentLocalFolder" : "localFolder";
            this.id = options.recent
                ? `recent:localFolder:${alias}:${entry.path}`
                : `${idPrefix}localFolder:${alias}:${entry.path}`;
        }
        else {
            this.contextValue = options.recent ? "recentFolder" : "folder";
            this.id = options.recent
                ? `recent:folder:${alias}:${entry.path}`
                : `${idPrefix}folder:${alias}:${entry.path}`;
        }
        this.path = entry.path;
        this.active = folderIsActive(alias, entry.path, this.local);
        this.archive =
            !this.active &&
                (0, foldersConfig_1.isArchiveFolderPath)(entry.path, (0, foldersConfig_1.cachedFoldersFile)());
        // Même icône local/distant : le glyphe `folder` décale le libellé (fausse indentation).
        // La distinction reste dans la description (`· local`) et l'icône du VirtualHost.
        const iconId = this.favorite ? "star-full" : "symbol-folder";
        const palette = this.active || this.archive
            ? undefined
            : (0, iconColors_1.resolveFolderIconPalette)(alias, entry, (0, foldersConfig_1.cachedFoldersFile)());
        this.iconPath = treeItemIcon(iconId, {
            active: this.active,
            archive: this.archive,
            palette,
        });
        this.command = {
            command: "sshFolders.openInNewWindow",
            title: vscode.l10n.t("Open in new window"),
            arguments: [
                {
                    kind: "folder",
                    alias,
                    path: entry.path,
                    ...(this.local ? { local: true } : {}),
                },
            ],
        };
        if (options.description !== undefined) {
            this.description = options.description;
        }
        else if (options.flat) {
            this.description = this.local
                ? vscode.l10n.t("{0} · local", alias)
                : (0, foldersConfig_1.hostDisplayLabel)((0, foldersConfig_1.cachedFoldersFile)(), alias);
        }
        else {
            this.description = entry.path;
        }
        const hostShown = this.local
            ? alias
            : (0, foldersConfig_1.hostDisplayLabel)((0, foldersConfig_1.cachedFoldersFile)(), alias);
        this.tooltip =
            options.tooltip ??
                (options.flat
                    ? `${this.label} — ${hostShown}:${entry.path}`
                    : `${alias}:${entry.path}`);
        if (this.favorite) {
            this.tooltip = `${this.tooltip}\n${vscode.l10n.t("Favorite")}`;
        }
        if (this.active) {
            this.resourceUri = activeResource(this.id);
            this.tooltip = `${this.tooltip}\n${vscode.l10n.t("Active folder")}`;
            const label = this.label?.toString() ?? (0, foldersConfig_1.folderLabel)(entry);
            this.accessibilityInformation = {
                label: vscode.l10n.t("{0}, {1}, active folder", label, String(this.description ?? entry.path)),
            };
        }
        else if (this.archive) {
            this.resourceUri = archiveResource(this.id);
            this.tooltip = `${this.tooltip}\n${vscode.l10n.t("Archive (inactive)")}`;
            const label = this.label?.toString() ?? (0, foldersConfig_1.folderLabel)(entry);
            this.accessibilityInformation = {
                label: vscode.l10n.t("{0}, {1}, archive", label, String(this.description ?? entry.path)),
            };
        }
    }
}
exports.FolderItem = FolderItem;
class HostGroupItem extends vscode.TreeItem {
    groupName;
    children;
    contextValue = "hostGroup";
    kind = "group";
    constructor(groupName, children, options = {}) {
        super(groupName, options.favorites
            ? vscode.TreeItemCollapsibleState.Expanded
            : vscode.TreeItemCollapsibleState.Collapsed);
        this.groupName = groupName;
        this.children = children;
        this.id = options.favorites
            ? "group:host-favorites"
            : `group:hosts:${groupName}`;
        this.iconPath = options.favorites
            ? new vscode.ThemeIcon("star-full")
            : new vscode.ThemeIcon("layers");
        this.tooltip = options.favorites
            ? vscode.l10n.t("{0}\nPinned at the top; also shown in the list below", groupName)
            : groupName;
    }
}
exports.HostGroupItem = HostGroupItem;
class FolderGroupItem extends vscode.TreeItem {
    groupName;
    stem;
    children;
    contextValue = "folderGroup";
    kind = "group";
    constructor(groupName, stem, children, active = false, options = {}) {
        super(groupName, options.favorites
            ? vscode.TreeItemCollapsibleState.Expanded
            : vscode.TreeItemCollapsibleState.Collapsed);
        this.groupName = groupName;
        this.stem = stem;
        this.children = children;
        const archive = !active &&
            !options.favorites &&
            children.length > 0 &&
            children.every((child) => child.archive);
        this.id = options.favorites
            ? `group:favorites:${stem}`
            : archive
                ? `group:archive:${stem}`
                : `group:${stem}`;
        this.iconPath = options.favorites
            ? new vscode.ThemeIcon("star-full")
            : archive
                ? new vscode.ThemeIcon("layers", archiveColor)
                : treeItemIcon("layers", { active, archive, palette: undefined });
        this.tooltip = options.favorites
            ? vscode.l10n.t("{0}\nPinned at the top; also shown in the list below", groupName)
            : active
                ? vscode.l10n.t("{0}\nActive folder", groupName)
                : archive
                    ? vscode.l10n.t("{0}\nArchive (inactive)", groupName)
                    : groupName;
        if (active) {
            this.resourceUri = activeResource(this.id);
            this.accessibilityInformation = {
                label: vscode.l10n.t("{0}, active folder", groupName),
            };
        }
        else if (archive) {
            this.resourceUri = archiveResource(this.id);
            this.accessibilityInformation = {
                label: vscode.l10n.t("{0}, archive", groupName),
            };
        }
    }
}
exports.FolderGroupItem = FolderGroupItem;
class StatusItem extends vscode.TreeItem {
    contextValue = "status";
    kind = "status";
    constructor(label) {
        super(label, vscode.TreeItemCollapsibleState.None);
        this.id = `status:${label}`;
        // Éviter sync~spin : rendu parfois vide / panneau noir dans l'EDH Cursor.
        this.iconPath = new vscode.ThemeIcon("loading~spin");
    }
}
exports.StatusItem = StatusItem;
let heldViewMode;
function configuredViewMode() {
    const value = vscode.workspace
        .getConfiguration("sshFolders")
        .get("view");
    if (value === "byFolder" || value === "recent") {
        return value;
    }
    return "byHost";
}
/** Garde le mode d'affichage en mémoire pour ne pas écrire sshFolders.view. */
function holdViewMode() {
    heldViewMode = configuredViewMode();
}
function releaseViewMode() {
    heldViewMode = undefined;
}
function rememberViewMode(mode) {
    heldViewMode = mode;
}
function getViewMode() {
    return heldViewMode ?? configuredViewMode();
}
function viewTitle(mode) {
    const suffix = (0, devMode_1.isDevMode)() ? " · dev" : "";
    if (mode === "byFolder") {
        const title = (0, foldersConfig_1.sortAlphabetical)((0, foldersConfig_1.cachedFoldersFile)())
            ? vscode.l10n.t("Folders A-Z")
            : vscode.l10n.t("Folders");
        return `${title}${suffix}`;
    }
    if (mode === "recent") {
        return `${vscode.l10n.t("Recent access")}${suffix}`;
    }
    return `${vscode.l10n.t("SSH - Folders")}${suffix}`;
}
function toFlatFolderItem(ref, options = {}) {
    return new FolderItem(ref.alias, ref.entry, {
        flat: true,
        title: (0, folderDisplay_1.displayFolderName)(ref.entry),
        local: ref.local,
        ...(options.idPrefix ? { idPrefix: options.idPrefix } : {}),
    });
}
function toFolderEntryFromLocal(entry) {
    return {
        path: entry.path,
        ...(entry.label ? { label: entry.label } : {}),
        ...(entry.favorite === true ? { favorite: true } : {}),
        ...(entry.color ? { color: entry.color } : {}),
    };
}
function folderItemsFromNested(alias, nodes, options = {}) {
    return nodes.map((node) => {
        const nestedChildren = node.children.length > 0
            ? folderItemsFromNested(alias, node.children, options)
            : [];
        return new FolderItem(alias, node.entry, {
            local: options.local,
            ...(nestedChildren.length > 0 ? { nestedChildren } : {}),
        });
    });
}
function listFoldersAlphabetical() {
    const data = (0, foldersConfig_1.cachedFoldersFile)() ?? { folders: {} };
    const refs = [];
    for (const [alias, entries] of Object.entries(data.folders)) {
        if ((0, foldersConfig_1.isHostHidden)(alias, data)) {
            continue;
        }
        for (const entry of entries) {
            refs.push({ alias, entry });
        }
    }
    for (const alias of (0, foldersConfig_1.localVirtualHosts)(data)) {
        if ((0, foldersConfig_1.isHostHidden)(alias, data)) {
            continue;
        }
        for (const entry of (0, foldersConfig_1.localFoldersForHost)(data, alias)) {
            refs.push({
                alias,
                entry: toFolderEntryFromLocal(entry),
                local: true,
            });
        }
    }
    return (0, folderDisplay_1.buildAzFolderTree)(refs, {
        sort: (0, foldersConfig_1.sortAlphabetical)(data),
        group: (0, foldersConfig_1.groupSameName)(data),
        data,
    }).map((node) => {
        if (node.kind === "leaf") {
            return toFlatFolderItem(node.item);
        }
        const children = node.items.map((item) => toFlatFolderItem(item));
        return new FolderGroupItem(node.name, node.stem, children, children.some((child) => child.active));
    });
}
function recentTooltip(entry, detail) {
    const when = new Date(entry.at).toLocaleString(vscode.env.language);
    return vscode.l10n.t("{0}\nLast access: {1}", detail, when);
}
function listRecentItems() {
    const data = (0, foldersConfig_1.cachedFoldersFile)() ?? { folders: {} };
    const items = [];
    for (const access of (0, recentAccess_1.listRecentAccess)((0, foldersConfig_1.recentLimit)(data))) {
        if ((0, foldersConfig_1.isHostHidden)(access.alias, data)) {
            continue;
        }
        const relative = (0, recentAccess_1.formatRelativeAccess)(access.at);
        const local = access.local === true;
        if (access.kind === "host") {
            items.push(new HostItem(access.alias, {
                description: relative,
                tooltip: recentTooltip(access, local
                    ? vscode.l10n.t("{0} (local)", access.alias)
                    : (0, foldersConfig_1.hostDisplayTooltip)((0, foldersConfig_1.hostDisplayLabel)(data, access.alias), access.alias)),
                recent: true,
                local,
            }));
            continue;
        }
        if (!access.path) {
            continue;
        }
        const entry = local
            ? (0, foldersConfig_1.findLocalFolderEntry)(data, access.alias, access.path) ?? {
                path: access.path,
            }
            : (0, foldersConfig_1.findFolderEntry)(data, access.alias, access.path) ?? {
                path: access.path,
            };
        items.push(new FolderItem(access.alias, entry, {
            flat: true,
            title: (0, folderDisplay_1.displayFolderName)(entry),
            description: local
                ? vscode.l10n.t("{0} · local · {1}", access.alias, relative)
                : `${(0, foldersConfig_1.hostDisplayLabel)(data, access.alias)} · ${relative}`,
            tooltip: recentTooltip(access, `${local ? access.alias : (0, foldersConfig_1.hostDisplayLabel)(data, access.alias)}:${access.path}`),
            recent: true,
            local,
        }));
    }
    return items;
}
function collectHostRootRefs(aliases, data) {
    const sshHosts = (0, foldersConfig_1.visibleHostAliases)(aliases ?? [], data);
    const localHosts = (0, foldersConfig_1.visibleHostAliases)((0, foldersConfig_1.localVirtualHosts)(data), data);
    const sshSet = new Set(sshHosts.map((alias) => alias.toLowerCase()));
    const refs = [
        ...sshHosts.map((alias) => ({
            alias,
            local: false,
            favorite: (0, foldersConfig_1.isFavoriteHost)(alias, data),
            displayLabel: (0, foldersConfig_1.hostDisplayLabel)(data, alias),
        })),
        ...localHosts
            .filter((alias) => !sshSet.has(alias.toLowerCase()))
            .map((alias) => ({
            alias,
            local: true,
            favorite: (0, foldersConfig_1.isFavoriteHost)(alias, data),
            displayLabel: alias,
        })),
    ];
    for (const alias of localHosts) {
        if (sshSet.has(alias.toLowerCase())) {
            refs.push({
                alias,
                local: true,
                favorite: (0, foldersConfig_1.isFavoriteHost)(alias, data),
                displayLabel: alias,
            });
        }
    }
    return refs;
}
function listByHostRoots(hostsReady) {
    const aliases = (0, sshConfig_1.cachedHostAliases)();
    if (aliases === undefined && !hostsReady) {
        return [new StatusItem(vscode.l10n.t("Loading…"))];
    }
    const data = (0, foldersConfig_1.cachedFoldersFile)();
    const refs = collectHostRootRefs(aliases, data);
    const toHostItem = (ref, idPrefix = "") => new HostItem(ref.alias, { local: ref.local, idPrefix });
    if (!(0, foldersConfig_1.repeatFavoriteHostsInList)(data)) {
        const sorted = [...refs];
        sorted.sort((a, b) => (0, foldersConfig_1.compareHostRoots)(a, b, data));
        return sorted.map((ref) => toHostItem(ref));
    }
    const favorites = refs.filter((ref) => ref.favorite);
    favorites.sort((a, b) => (0, foldersConfig_1.compareHostRoots)(a, b, data));
    const main = [...refs];
    main.sort((a, b) => (0, foldersConfig_1.compareHostRoots)(a, b, data, { ignoreFavoritePin: true }));
    const items = [];
    if (favorites.length > 0) {
        items.push(new HostGroupItem(vscode.l10n.t("Favorites"), favorites.map((ref) => toHostItem(ref, "pin:")), { favorites: true }));
    }
    items.push(...main.map((ref) => toHostItem(ref)));
    return items;
}
class SshFoldersTreeProvider {
    onDidChangeTreeDataEmitter = new vscode.EventEmitter();
    onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;
    hostsReady = false;
    markHostsReady() {
        this.hostsReady = true;
        this.refresh();
    }
    refresh() {
        refreshActiveDecorations();
        this.onDidChangeTreeDataEmitter.fire(undefined);
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        try {
            if (!element) {
                const mode = getViewMode();
                if (mode === "byFolder") {
                    return listFoldersAlphabetical();
                }
                if (mode === "recent") {
                    return listRecentItems();
                }
                return listByHostRoots(this.hostsReady);
            }
            if (element instanceof HostGroupItem) {
                return element.children;
            }
            if (element instanceof FolderGroupItem) {
                return element.children;
            }
            if (element instanceof FolderItem &&
                element.nestedChildren.length > 0) {
                return element.nestedChildren;
            }
            if (element instanceof HostItem &&
                (element.contextValue === "host" ||
                    element.contextValue === "localHost") &&
                getViewMode() === "byHost") {
                const data = (0, foldersConfig_1.cachedFoldersFile)() ?? { folders: {} };
                if (element.local) {
                    const folders = (0, foldersConfig_1.localFoldersForHost)(data, element.alias).map((entry) => toFolderEntryFromLocal(entry));
                    return folderItemsFromNested(element.alias, (0, folderDisplay_1.nestArchiveFolderEntries)(folders, {
                        alphabetical: (0, foldersConfig_1.sortAlphabetical)(data),
                        data,
                    }), { local: true });
                }
                const folders = (0, foldersConfig_1.foldersForHost)(data, element.alias);
                return folderItemsFromNested(element.alias, (0, folderDisplay_1.nestArchiveFolderEntries)(folders, {
                    alphabetical: (0, foldersConfig_1.sortAlphabetical)(data),
                    data,
                }));
            }
            return [];
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            void vscode.window.showErrorMessage(vscode.l10n.t("SSH - Folders: unable to load the tree. {0}", message));
            return [];
        }
    }
}
exports.SshFoldersTreeProvider = SshFoldersTreeProvider;
//# sourceMappingURL=treeProvider.js.map