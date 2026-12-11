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
exports.HOST_SOURCE_BAK_SUFFIX = exports.ICON_COLOR_FILTERS_BAK_SUFFIX = exports.ICON_PALETTE_NAMES = exports.ACTIVE_COLOR_NAMES = exports.DEFAULT_LOCAL_SEED = exports.VIRTUAL_HOST_POSITIONS = exports.MAX_CONNECT_WARMUP_DELAY_MS = exports.MAX_CONNECT_WARMUP_ATTEMPTS = exports.DEFAULT_SETTINGS = exports.MAX_RECENT_LIMIT = exports.DEFAULT_RECENT_LIMIT = void 0;
exports.getFoldersConfigPath = getFoldersConfigPath;
exports.folderLabel = folderLabel;
exports.assertRemotePath = assertRemotePath;
exports.assertLocalPath = assertLocalPath;
exports.expandLocalPath = expandLocalPath;
exports.toTildePath = toTildePath;
exports.listLocalSubdirectories = listLocalSubdirectories;
exports.sameLocalPath = sameLocalPath;
exports.projectsRootForHost = projectsRootForHost;
exports.repairPathUnderProjectsRoot = repairPathUnderProjectsRoot;
exports.hostSourceAlias = hostSourceAlias;
exports.resolveFoldersJsonKey = resolveFoldersJsonKey;
exports.hostDisplayLabel = hostDisplayLabel;
exports.hostDisplayTooltip = hostDisplayTooltip;
exports.foldersForHost = foldersForHost;
exports.findFolderEntry = findFolderEntry;
exports.localVirtualHosts = localVirtualHosts;
exports.localFoldersForHost = localFoldersForHost;
exports.findLocalFolderEntry = findLocalFolderEntry;
exports.serializeFoldersForJson = serializeFoldersForJson;
exports.parseActiveColor = parseActiveColor;
exports.migrateLegacyIconColorFilters = migrateLegacyIconColorFilters;
exports.normalizeIconColorFilter = normalizeIconColorFilter;
exports.normalizeHostConnectWarmup = normalizeHostConnectWarmup;
exports.hostConnectWarmupOverride = hostConnectWarmupOverride;
exports.connectWarmupEnabled = connectWarmupEnabled;
exports.connectWarmupOptions = connectWarmupOptions;
exports.hostDefaultFolderOverride = hostDefaultFolderOverride;
exports.normalizeHostIconColors = normalizeHostIconColors;
exports.parseIconPaletteColor = parseIconPaletteColor;
exports.activeColorOf = activeColorOf;
exports.repeatFavoriteHostsInList = repeatFavoriteHostsInList;
exports.favoriteHostIconColorOf = favoriteHostIconColorOf;
exports.applyMissingDefaults = applyMissingDefaults;
exports.normalizeFileWithMeta = normalizeFileWithMeta;
exports.invalidateFoldersCache = invalidateFoldersCache;
exports.cachedFoldersFile = cachedFoldersFile;
exports.readFoldersFile = readFoldersFile;
exports.orderDefaultsForJson = orderDefaultsForJson;
exports.tidyFoldersData = tidyFoldersData;
exports.tidyFoldersFile = tidyFoldersFile;
exports.writeFoldersFile = writeFoldersFile;
exports.defaultFolderPath = defaultFolderPath;
exports.defaultHostFolderTemplate = defaultHostFolderTemplate;
exports.expandDefaultHostFolderTemplate = expandDefaultHostFolderTemplate;
exports.resolveDefaultHostFolder = resolveDefaultHostFolder;
exports.sortAlphabetical = sortAlphabetical;
exports.groupSameName = groupSameName;
exports.virtualHostPosition = virtualHostPosition;
exports.compareHostRoots = compareHostRoots;
exports.hiddenHostPatterns = hiddenHostPatterns;
exports.lastFolderNames = lastFolderNames;
exports.lastFolderRank = lastFolderRank;
exports.isLastFolderLabel = isLastFolderLabel;
exports.archiveParentNames = archiveParentNames;
exports.pathParentName = pathParentName;
exports.isArchiveFolderPath = isArchiveFolderPath;
exports.hostScriptEntries = hostScriptEntries;
exports.hostScriptsForEvent = hostScriptsForEvent;
exports.hostPatternMatches = hostPatternMatches;
exports.isHostHidden = isHostHidden;
exports.favoriteHostNames = favoriteHostNames;
exports.isFavoriteHost = isFavoriteHost;
exports.isFavoriteFolder = isFavoriteFolder;
exports.visibleHostAliases = visibleHostAliases;
exports.recentLimit = recentLimit;
exports.labelFromDefaultFolder = labelFromDefaultFolder;
exports.addFolderEntries = addFolderEntries;
exports.addLocalFolderEntries = addLocalFolderEntries;
exports.addFolderEntry = addFolderEntry;
exports.addLocalFolderEntry = addLocalFolderEntry;
exports.renameFolderEntry = renameFolderEntry;
exports.renameLocalFolderEntry = renameLocalFolderEntry;
exports.removeFolderEntry = removeFolderEntry;
exports.removeLocalFolderEntry = removeLocalFolderEntry;
exports.toggleFolderFavorite = toggleFolderFavorite;
exports.toggleLocalFolderFavorite = toggleLocalFolderFavorite;
exports.toggleHostFavorite = toggleHostFavorite;
exports.ensureFoldersFile = ensureFoldersFile;
const fs = __importStar(require("fs/promises"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const devMode_1 = require("./devMode");
const sshConfig_1 = require("./sshConfig");
exports.DEFAULT_RECENT_LIMIT = 20;
exports.MAX_RECENT_LIMIT = 100;
/**
 * Clés écrites dans `defaults` lorsqu'elles manquent dans ssh-folders.json.
 * Chaque nouveau réglage s'ajoute ici, dans le schéma et dans l'exemple.
 * `DefaultFolder: ""` = placeholder documentaire (ignoré à l'exécution tant que vide).
 * `DefaultHostFolder: ""` = pas de dossier au clic hôte ; sinon chemin POSIX avec `USERNAME`.
 */
exports.DEFAULT_SETTINGS = {
    DefaultFolder: "",
    DefaultHostFolder: "/home/USERNAME",
    RecentLimit: exports.DEFAULT_RECENT_LIMIT,
    ActiveColor: "green",
    SortAlphabetical: true,
    GroupSameName: true,
    HiddenHosts: [],
    FavoriteHosts: [],
    LastFolder: ["Projects", "_old"],
    ArchiveParents: ["_old", "old"],
    /** Position des VirtualHost dans la vue par hôte : top | bottom | alphabet. */
    VirtualHostPosition: "alphabet",
    HostIconColors: {},
    IconColorFilters: [],
    /** Couleur palette des hôtes dans defaults.FavoriteHosts. "" = désactivé. */
    FavoriteHostIconColor: "",
    /**
     * Vue par hôte : groupe Favoris en tête et hôtes favoris aussi dans la liste triée.
     * false = une seule entrée (favoris en tête via le tri).
     */
    RepeatFavoriteHostsInList: false,
    HostScripts: [
        { host: "*", when: "connect", command: "pullskills" },
        { host: "*", when: "disconnect", command: "pushskills" },
    ],
    /**
     * Avant Remote-SSH : sondes `ssh` locales pour établir le routage (VPN, bastion…).
     * `HostConnectWarmup` par motif prime sur cette valeur.
     */
    ConnectWarmup: false,
    ConnectWarmupAttempts: 2,
    ConnectWarmupDelayMs: 1500,
    HostConnectWarmup: {},
};
exports.MAX_CONNECT_WARMUP_ATTEMPTS = 5;
exports.MAX_CONNECT_WARMUP_DELAY_MS = 60_000;
exports.VIRTUAL_HOST_POSITIONS = ["alphabet", "top", "bottom"];
/** Proposition initiale si `local` est absent du JSON (pas si `local: []` explicite). */
exports.DEFAULT_LOCAL_SEED = [
    {
        VirtualHost: "local",
        path: "~/Documents",
        label: "Documents",
    },
];
exports.ACTIVE_COLOR_NAMES = [
    "green",
    "blue",
    "orange",
    "red",
    "purple",
    "yellow",
];
/** Noms de palette pour les icônes (JSON). `grey` ≈ archive au repos ; l’archive système prime toujours. */
exports.ICON_PALETTE_NAMES = [
    "green",
    "blue",
    "orange",
    "red",
    "purple",
    "yellow",
    "cyan",
    "teal",
    "magenta",
    "pink",
    "brown",
    "grey",
    "lime",
    "indigo",
    "gold",
    "coral",
    "olive",
    "navy",
    "rose",
    "amber",
];
const ACTIVE_COLOR_ALIASES = {
    green: "green",
    vert: "green",
    blue: "blue",
    bleu: "blue",
    orange: "orange",
    red: "red",
    rouge: "red",
    purple: "purple",
    violet: "purple",
    yellow: "yellow",
    jaune: "yellow",
};
const ICON_PALETTE_ALIASES = {
    ...ACTIVE_COLOR_ALIASES,
    cyan: "cyan",
    teal: "teal",
    turquoise: "teal",
    magenta: "magenta",
    pink: "pink",
    rose: "rose",
    brown: "brown",
    marron: "brown",
    grey: "grey",
    gray: "grey",
    gris: "grey",
    lime: "lime",
    citron: "lime",
    indigo: "indigo",
    gold: "gold",
    or: "gold",
    coral: "coral",
    corail: "coral",
    olive: "olive",
    navy: "navy",
    marine: "navy",
    amber: "amber",
    ambre: "amber",
};
const EMPTY_FILE = { folders: {} };
const RELATIVE_SCHEMA = "./remote-folders.schema.json";
function bundledExamplePath() {
    return path.join(__dirname, "..", "examples", "ssh-folders.example.json");
}
function bundledSchemaPath() {
    return path.join(__dirname, "..", "schemas", "remote-folders.schema.json");
}
async function copySchemaNextToConfig(configPath) {
    if ((0, devMode_1.isDevMode)()) {
        return;
    }
    const dest = path.join(path.dirname(configPath), "remote-folders.schema.json");
    await fs.copyFile(bundledSchemaPath(), dest);
}
/** Copie le schéma seulement s'il n'est pas déjà à côté du JSON. */
async function copySchemaIfAbsent(configPath) {
    if ((0, devMode_1.isDevMode)()) {
        return;
    }
    const dest = path.join(path.dirname(configPath), "remote-folders.schema.json");
    try {
        await fs.copyFile(bundledSchemaPath(), dest, fs.constants.COPYFILE_EXCL);
    }
    catch (error) {
        const err = error;
        if (err.code === "EEXIST" || err.code === "ENOENT") {
            return;
        }
        throw error;
    }
}
function expandHome(filePath) {
    if (filePath === "~") {
        return os.homedir();
    }
    if (filePath.startsWith("~/") || filePath.startsWith("~\\")) {
        return path.join(os.homedir(), filePath.slice(2));
    }
    return filePath;
}
function getFoldersConfigPath() {
    if ((0, devMode_1.isDevMode)()) {
        return (0, devMode_1.devFoldersConfigPath)();
    }
    const custom = vscode.workspace
        .getConfiguration("sshFolders")
        .get("configPath");
    if (custom && custom.trim()) {
        return expandHome(custom.trim());
    }
    return path.join(os.homedir(), ".ssh", "extensions", "ssh-folders.json");
}
function pathBaseName(filePath) {
    const normalized = filePath.replace(/\\/g, "/").replace(/\/+$/, "");
    return path.posix.basename(normalized) || filePath;
}
function folderLabel(entry) {
    if (entry.label && entry.label.trim()) {
        return entry.label.trim();
    }
    return pathBaseName(entry.path);
}
function assertRemotePath(remotePath) {
    const trimmed = remotePath.trim();
    if (!trimmed.startsWith("/")) {
        throw new Error(vscode.l10n.t("Remote path must be absolute (start with /)."));
    }
    if (trimmed.includes("~")) {
        throw new Error(vscode.l10n.t("Remote path must not contain ~."));
    }
    return trimmed;
}
/** Conserve ~ dans le JSON ; le chemin résolu doit être absolu. */
function assertLocalPath(localPath) {
    const trimmed = localPath.trim();
    if (!trimmed) {
        throw new Error(vscode.l10n.t("Local path cannot be empty."));
    }
    const expanded = expandHome(trimmed);
    if (!path.isAbsolute(expanded)) {
        throw new Error(vscode.l10n.t("Local path must be absolute or start with ~ (e.g. ~/Documents/Projects)."));
    }
    return trimmed;
}
function expandLocalPath(localPath) {
    return path.normalize(expandHome(localPath.trim()));
}
/** Affiche un chemin local avec ~ si sous le home (ex. ~/Documents). */
function toTildePath(localPath) {
    const absolute = expandLocalPath(localPath);
    const home = path.normalize(os.homedir());
    if (absolute === home) {
        return "~";
    }
    const prefix = home.endsWith(path.sep) ? home : home + path.sep;
    if (absolute.startsWith(prefix)) {
        return `~/${absolute.slice(prefix.length).replace(/\\/g, "/")}`;
    }
    return absolute.replace(/\\/g, "/");
}
/** Sous-dossiers d'un chemin local (~ ou absolu), sans les dossiers cachés. */
async function listLocalSubdirectories(localPath) {
    const absolute = expandLocalPath(localPath);
    let entries;
    try {
        entries = await fs.readdir(absolute, { withFileTypes: true });
    }
    catch {
        return [];
    }
    return entries
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
        .map((entry) => entry.name)
        .sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
}
function sameLocalPath(a, b) {
    return expandLocalPath(a) === expandLocalPath(b);
}
/** Dossier projects d'un hôte (libellé Projects, chemin se terminant par /projects, ou DefaultFolder). */
function projectsRootForHost(host, folders, globalDefault) {
    const list = folders[host] ?? [];
    for (const entry of list) {
        if (entry.label?.trim().toLocaleLowerCase("fr") === "projects") {
            return entry.path.replace(/\/+$/, "");
        }
    }
    for (const entry of list) {
        const normalized = entry.path.replace(/\/+$/, "");
        if (normalized.endsWith("/projects")) {
            return normalized;
        }
    }
    return globalDefault?.replace(/\/+$/, "");
}
/**
 * Corrige /opt/docker/foo → /opt/docker/projects/foo quand le dossier projects existe
 * mais a été omis à la saisie manuelle.
 */
function repairPathUnderProjectsRoot(remotePath, projectsRoot) {
    const root = projectsRoot.replace(/\/+$/, "");
    const parent = path.posix.dirname(root);
    const rootBase = path.posix.basename(root);
    const prefix = `${parent}/`;
    if (!remotePath.startsWith(prefix)) {
        return remotePath;
    }
    if (remotePath === root || remotePath.startsWith(`${root}/`)) {
        return remotePath;
    }
    const rest = remotePath.slice(prefix.length);
    if (rest === rootBase || rest.startsWith(`${rootBase}/`)) {
        return remotePath;
    }
    return `${root}/${rest.replace(/^\/+/, "")}`;
}
/** Alias SSH d'une clé `folders` : `Source` s'il est défini, sinon la clé. */
function hostSourceAlias(data, jsonKey) {
    const settings = data?.hostFolderSettings;
    if (!settings) {
        return jsonKey;
    }
    const settingsKey = Object.keys(settings).find((key) => key === jsonKey) ??
        Object.keys(settings).find((key) => (0, sshConfig_1.sameHost)(key, jsonKey));
    const source = settingsKey ? settings[settingsKey]?.Source?.trim() : "";
    return source || jsonKey;
}
function foldersLookupKeys(data) {
    const keys = Object.keys(data.folders);
    for (const key of Object.keys(data.hostFolderSettings ?? {})) {
        if (!keys.some((existing) => existing === key)) {
            keys.push(key);
        }
    }
    return keys;
}
/**
 * Clé JSON canonique pour un alias SSH ou un libellé affiché.
 * Correspondance `Source` d'abord (premier gagnant si doublon), puis la clé.
 */
function resolveFoldersJsonKey(data, sshOrKey) {
    if (!data) {
        return undefined;
    }
    const keys = foldersLookupKeys(data);
    const bySource = keys.find((key) => (0, sshConfig_1.sameHost)(hostSourceAlias(data, key), sshOrKey));
    if (bySource) {
        return bySource;
    }
    return keys.find((key) => (0, sshConfig_1.sameHost)(key, sshOrKey));
}
/** Libellé SSH-Folders : clé JSON si l'hôte a une entrée, sinon l'alias. */
function hostDisplayLabel(data, sshAlias, local = false) {
    if (local || !data) {
        return sshAlias;
    }
    return resolveFoldersJsonKey(data, sshAlias) ?? sshAlias;
}
/** Infobulle hôte : « libellé (Source) » si les deux noms diffèrent. */
function hostDisplayTooltip(display, source) {
    if ((0, sshConfig_1.sameHost)(display, source)) {
        return display;
    }
    return `${display} (${source})`;
}
function foldersForHost(data, host) {
    const entries = [];
    const seen = new Set();
    for (const [key, list] of Object.entries(data.folders)) {
        const source = hostSourceAlias(data, key);
        if (!(0, sshConfig_1.sameHost)(source, host) && !(0, sshConfig_1.sameHost)(key, host)) {
            continue;
        }
        for (const entry of list) {
            if (seen.has(entry.path)) {
                continue;
            }
            seen.add(entry.path);
            entries.push(entry);
        }
    }
    return entries;
}
function findFolderEntry(data, host, remotePath) {
    return foldersForHost(data, host).find((entry) => entry.path === remotePath);
}
/** Noms de VirtualHost distincts (casse conservée de la première occurrence). */
function localVirtualHosts(data) {
    const list = data?.local ?? [];
    const names = [];
    const seen = new Set();
    for (const entry of list) {
        const key = entry.VirtualHost.toLowerCase();
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        names.push(entry.VirtualHost);
    }
    return names;
}
function localFoldersForHost(data, virtualHost) {
    const list = data?.local ?? [];
    const entries = [];
    const seen = new Set();
    for (const entry of list) {
        if (!(0, sshConfig_1.sameHost)(entry.VirtualHost, virtualHost)) {
            continue;
        }
        const key = expandLocalPath(entry.path);
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        entries.push(entry);
    }
    return entries;
}
function findLocalFolderEntry(data, virtualHost, localPath) {
    return localFoldersForHost(data, virtualHost).find((entry) => sameLocalPath(entry.path, localPath));
}
function existingHostKey(data, host) {
    const resolved = resolveFoldersJsonKey(data, host);
    if (!resolved) {
        return undefined;
    }
    if (Object.prototype.hasOwnProperty.call(data.folders, resolved)) {
        return resolved;
    }
    return Object.keys(data.folders).find((key) => (0, sshConfig_1.sameHost)(key, resolved));
}
function existingVirtualHostName(data, virtualHost) {
    return data.local?.find((entry) => (0, sshConfig_1.sameHost)(entry.VirtualHost, virtualHost))
        ?.VirtualHost;
}
function isFolderEntry(value) {
    if (!value || typeof value !== "object") {
        return false;
    }
    const entry = value;
    return typeof entry.path === "string";
}
function normalizeFolderEntryList(raw) {
    if (!Array.isArray(raw)) {
        return [];
    }
    return raw
        .filter(isFolderEntry)
        .map((entry) => {
        const color = parseIconPaletteColor(entry.color);
        return {
            path: entry.path,
            ...(entry.label ? { label: entry.label } : {}),
            ...(entry.favorite === true ? { favorite: true } : {}),
            ...(color ? { color } : {}),
        };
    });
}
function parseHostFoldersValue(raw) {
    if (Array.isArray(raw)) {
        return { items: normalizeFolderEntryList(raw) };
    }
    if (!raw || typeof raw !== "object") {
        return { items: [] };
    }
    const rec = raw;
    const items = normalizeFolderEntryList(rec.items ?? rec.folders ?? rec.entries);
    const settings = {};
    let hasSettings = false;
    if (typeof rec.Source === "string" && rec.Source.trim()) {
        settings.Source = rec.Source.trim();
        hasSettings = true;
    }
    if (Object.prototype.hasOwnProperty.call(rec, "DefaultHostFolder")) {
        if (typeof rec.DefaultHostFolder !== "string") {
            return hasSettings ? { items, settings } : { items };
        }
        const trimmed = rec.DefaultHostFolder.trim();
        if (trimmed) {
            expandDefaultHostFolderTemplate(trimmed, "user");
        }
        settings.DefaultHostFolder = trimmed ? trimmed : "";
        hasSettings = true;
    }
    if (hasSettings) {
        return { items, settings };
    }
    return items.length > 0 ? { items } : { items: [] };
}
/** Sérialise `folders` en bloc `{ Source, DefaultHostFolder?, items }`. */
function serializeFoldersForJson(data) {
    const out = {};
    const settings = data.hostFolderSettings ?? {};
    const hosts = new Set([...Object.keys(data.folders), ...Object.keys(settings)]);
    for (const host of hosts) {
        const items = data.folders[host] ?? [];
        const settingsKey = Object.keys(settings).find((key) => (0, sshConfig_1.sameHost)(key, host)) ?? host;
        const block = settings[settingsKey];
        const hasDefault = block &&
            Object.prototype.hasOwnProperty.call(block, "DefaultHostFolder");
        const source = block?.Source?.trim() || host;
        if (!hasDefault && items.length === 0 && !block?.Source?.trim()) {
            continue;
        }
        const serialized = { Source: source };
        if (hasDefault) {
            serialized.DefaultHostFolder = block.DefaultHostFolder ?? "";
        }
        serialized.items = items;
        if (hasDefault || items.length > 0 || Boolean(block?.Source?.trim())) {
            out[host] = serialized;
        }
    }
    return out;
}
function isLocalFolderEntry(value) {
    if (!value || typeof value !== "object") {
        return false;
    }
    const entry = value;
    return (typeof entry.VirtualHost === "string" &&
        entry.VirtualHost.trim().length > 0 &&
        typeof entry.path === "string" &&
        entry.path.trim().length > 0);
}
function normalizeDefaults(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return undefined;
    }
    const rec = raw;
    const defaults = { ...rec };
    if (typeof rec.DefaultFolder === "string") {
        const trimmed = rec.DefaultFolder.trim();
        // Chaîne vide : clé conservée dans le JSON (documentation), ignorée à l'usage.
        defaults.DefaultFolder = trimmed ? assertRemotePath(trimmed) : "";
    }
    else {
        delete defaults.DefaultFolder;
    }
    if (typeof rec.DefaultHostFolder === "string") {
        const trimmed = rec.DefaultHostFolder.trim();
        if (trimmed) {
            expandDefaultHostFolderTemplate(trimmed, "user");
            defaults.DefaultHostFolder = trimmed;
        }
        else {
            defaults.DefaultHostFolder = "";
        }
    }
    else {
        delete defaults.DefaultHostFolder;
    }
    if (typeof rec.RecentLimit === "number" && Number.isFinite(rec.RecentLimit)) {
        defaults.RecentLimit = Math.min(exports.MAX_RECENT_LIMIT, Math.max(1, Math.round(rec.RecentLimit)));
    }
    else {
        delete defaults.RecentLimit;
    }
    if (typeof rec.ActiveColor === "string" && parseActiveColor(rec.ActiveColor)) {
        defaults.ActiveColor = rec.ActiveColor.trim();
    }
    else {
        delete defaults.ActiveColor;
    }
    if (typeof rec.SortAlphabetical === "boolean") {
        defaults.SortAlphabetical = rec.SortAlphabetical;
    }
    else {
        delete defaults.SortAlphabetical;
    }
    if (typeof rec.GroupSameName === "boolean") {
        defaults.GroupSameName = rec.GroupSameName;
    }
    else {
        delete defaults.GroupSameName;
    }
    if (Array.isArray(rec.HiddenHosts)) {
        defaults.HiddenHosts = rec.HiddenHosts.filter((item) => typeof item === "string" && item.trim().length > 0).map((item) => item.trim());
    }
    else {
        delete defaults.HiddenHosts;
    }
    if (Array.isArray(rec.FavoriteHosts)) {
        defaults.FavoriteHosts = rec.FavoriteHosts.filter((item) => typeof item === "string" && item.trim().length > 0).map((item) => item.trim());
    }
    else {
        delete defaults.FavoriteHosts;
    }
    if (Array.isArray(rec.LastFolder)) {
        defaults.LastFolder = rec.LastFolder.filter((item) => typeof item === "string" && item.trim().length > 0).map((item) => item.trim());
    }
    else {
        delete defaults.LastFolder;
    }
    if (Array.isArray(rec.ArchiveParents)) {
        defaults.ArchiveParents = rec.ArchiveParents.filter((item) => typeof item === "string" && item.trim().length > 0).map((item) => item.trim());
    }
    else {
        delete defaults.ArchiveParents;
    }
    if (typeof rec.VirtualHostPosition === "string" &&
        exports.VIRTUAL_HOST_POSITIONS.includes(rec.VirtualHostPosition)) {
        defaults.VirtualHostPosition = rec.VirtualHostPosition;
    }
    else {
        delete defaults.VirtualHostPosition;
    }
    const hostColors = normalizeHostIconColors(rec.HostIconColors);
    if (hostColors) {
        defaults.HostIconColors = hostColors;
    }
    else {
        delete defaults.HostIconColors;
    }
    if (Array.isArray(rec.IconColorFilters)) {
        const filters = rec.IconColorFilters.map((item) => normalizeIconColorFilter(item)).filter((item) => item !== undefined);
        if (filters.length > 0) {
            defaults.IconColorFilters = filters;
        }
        else {
            delete defaults.IconColorFilters;
        }
    }
    else {
        delete defaults.IconColorFilters;
    }
    if (typeof rec.FavoriteHostIconColor === "string") {
        const trimmed = rec.FavoriteHostIconColor.trim();
        if (!trimmed) {
            defaults.FavoriteHostIconColor = "";
        }
        else if (parseIconPaletteColor(trimmed)) {
            defaults.FavoriteHostIconColor = trimmed;
        }
        else {
            delete defaults.FavoriteHostIconColor;
        }
    }
    else {
        delete defaults.FavoriteHostIconColor;
    }
    if (typeof rec.RepeatFavoriteHostsInList === "boolean") {
        defaults.RepeatFavoriteHostsInList = rec.RepeatFavoriteHostsInList;
    }
    else {
        delete defaults.RepeatFavoriteHostsInList;
    }
    if (Array.isArray(rec.HostScripts)) {
        defaults.HostScripts = rec.HostScripts.map((item) => normalizeHostScriptEntry(item)).filter((item) => item !== undefined);
    }
    else {
        delete defaults.HostScripts;
    }
    if (typeof rec.ConnectWarmup === "boolean") {
        defaults.ConnectWarmup = rec.ConnectWarmup;
    }
    else {
        delete defaults.ConnectWarmup;
    }
    if (typeof rec.ConnectWarmupAttempts === "number") {
        defaults.ConnectWarmupAttempts = rec.ConnectWarmupAttempts;
    }
    else {
        delete defaults.ConnectWarmupAttempts;
    }
    if (typeof rec.ConnectWarmupDelayMs === "number") {
        defaults.ConnectWarmupDelayMs = rec.ConnectWarmupDelayMs;
    }
    else {
        delete defaults.ConnectWarmupDelayMs;
    }
    const hostConnectWarmup = normalizeHostConnectWarmup(rec.HostConnectWarmup);
    if (hostConnectWarmup) {
        defaults.HostConnectWarmup = hostConnectWarmup;
    }
    else {
        delete defaults.HostConnectWarmup;
    }
    return Object.keys(defaults).length > 0 ? defaults : undefined;
}
function normalizeHex(value) {
    const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(value);
    if (!match) {
        return undefined;
    }
    const body = match[1];
    if (body.length === 3) {
        return `#${body[0]}${body[0]}${body[1]}${body[1]}${body[2]}${body[2]}`;
    }
    return `#${body}`;
}
function parseActiveColor(raw) {
    if (typeof raw !== "string") {
        return undefined;
    }
    const text = raw.trim().toLowerCase();
    const name = ACTIVE_COLOR_ALIASES[text];
    if (name) {
        return { kind: "name", name };
    }
    const hex = normalizeHex(text);
    if (!hex) {
        return undefined;
    }
    return { kind: "hex", hex };
}
function iconColorFilterHasMatcher(filter) {
    return (filter.name !== undefined ||
        filter.label !== undefined ||
        filter.path !== undefined ||
        filter.favorite === true ||
        filter.archive === true);
}
/** Ancien raccourci : `path` sans `/` ni joker → `label` (entrée dossier). */
function migrateLegacyIconColorFilters(filters) {
    if (!Array.isArray(filters)) {
        return { filters, changed: false };
    }
    let changed = false;
    const next = filters.map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            return item;
        }
        const rec = item;
        if (rec.scope !== "folder") {
            return item;
        }
        if (typeof rec.label === "string" && rec.label.trim()) {
            return item;
        }
        if (typeof rec.path !== "string") {
            return item;
        }
        const path = rec.path.trim();
        if (!path || /[*?]/.test(path) || path.includes("/")) {
            return item;
        }
        const { path: _legacy, ...rest } = rec;
        changed = true;
        return { ...rest, label: path };
    });
    return { filters: next, changed };
}
exports.ICON_COLOR_FILTERS_BAK_SUFFIX = ".icon-color-filters.bak";
exports.HOST_SOURCE_BAK_SUFFIX = ".source.bak";
function isIconColorFilterScope(value) {
    return value === "host" || value === "folder";
}
function normalizeIconColorFilter(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return undefined;
    }
    const rec = raw;
    if (!isIconColorFilterScope(rec.scope)) {
        return undefined;
    }
    const color = parseIconPaletteColor(rec.color);
    if (!color) {
        return undefined;
    }
    const filter = { scope: rec.scope, color };
    if (typeof rec.name === "string" && rec.name.trim()) {
        filter.name = rec.name.trim();
    }
    if (typeof rec.label === "string" && rec.label.trim()) {
        filter.label = rec.label.trim();
    }
    if (typeof rec.path === "string" && rec.path.trim()) {
        filter.path = rec.path.trim();
    }
    if (rec.favorite === true) {
        filter.favorite = true;
    }
    if (rec.archive === true) {
        filter.archive = true;
    }
    if (!iconColorFilterHasMatcher(filter)) {
        return undefined;
    }
    if (filter.scope === "host" &&
        (filter.archive === true || filter.path || filter.label)) {
        return undefined;
    }
    return filter;
}
function normalizeHostConnectWarmup(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return undefined;
    }
    const out = {};
    for (const [key, value] of Object.entries(raw)) {
        const pattern = key.trim();
        if (!pattern || typeof value !== "boolean") {
            continue;
        }
        out[pattern] = value;
    }
    return Object.keys(out).length > 0 ? out : undefined;
}
/** `HostConnectWarmup` : première entrée dont le motif correspond. */
function hostConnectWarmupOverride(data, alias) {
    const map = data?.defaults?.HostConnectWarmup;
    if (!map || typeof map !== "object") {
        return undefined;
    }
    for (const [key, value] of Object.entries(map)) {
        if (!hostPatternMatches(key, alias)) {
            continue;
        }
        if (typeof value === "boolean") {
            return value;
        }
    }
    return undefined;
}
/** Vrai si des sondes SSH doivent précéder Remote-SSH pour cet alias. */
function connectWarmupEnabled(data, alias) {
    const override = hostConnectWarmupOverride(data, alias);
    if (override !== undefined) {
        return override;
    }
    if (data?.defaults?.ConnectWarmup === true) {
        return true;
    }
    return exports.DEFAULT_SETTINGS.ConnectWarmup;
}
function connectWarmupOptions(data) {
    const attemptsRaw = data?.defaults?.ConnectWarmupAttempts;
    let attempts = exports.DEFAULT_SETTINGS.ConnectWarmupAttempts;
    if (typeof attemptsRaw === "number" &&
        Number.isFinite(attemptsRaw) &&
        attemptsRaw >= 1) {
        attempts = Math.min(exports.MAX_CONNECT_WARMUP_ATTEMPTS, Math.floor(attemptsRaw));
    }
    const delayRaw = data?.defaults?.ConnectWarmupDelayMs;
    let delayMs = exports.DEFAULT_SETTINGS.ConnectWarmupDelayMs;
    if (typeof delayRaw === "number" &&
        Number.isFinite(delayRaw) &&
        delayRaw >= 0) {
        delayMs = Math.min(exports.MAX_CONNECT_WARMUP_DELAY_MS, Math.floor(delayRaw));
    }
    return { attempts, delayMs };
}
/** `false` = connexion sans dossier pour cet hôte ; chaîne = modèle ; `undefined` = pas d'entrée. */
function hostDefaultFolderOverride(data, alias) {
    const map = data?.hostFolderSettings;
    if (!map || typeof map !== "object") {
        return undefined;
    }
    const resolved = resolveFoldersJsonKey(data, alias);
    const key = (resolved &&
        (Object.keys(map).find((entry) => entry === resolved) ??
            Object.keys(map).find((entry) => (0, sshConfig_1.sameHost)(entry, resolved)))) ||
        Object.keys(map).find((entry) => (0, sshConfig_1.sameHost)(entry, alias));
    if (!key) {
        return undefined;
    }
    const raw = map[key]?.DefaultHostFolder;
    if (raw === undefined) {
        return undefined;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
        return false;
    }
    return trimmed;
}
function normalizeHostIconColors(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return undefined;
    }
    const out = {};
    for (const [key, value] of Object.entries(raw)) {
        const alias = key.trim();
        if (!alias || typeof value !== "string") {
            continue;
        }
        const parsed = parseIconPaletteColor(value);
        if (parsed) {
            out[alias] = parsed;
        }
    }
    return Object.keys(out).length > 0 ? out : undefined;
}
function parseIconPaletteColor(raw) {
    if (typeof raw !== "string") {
        return undefined;
    }
    const text = raw.trim().toLowerCase();
    const alias = ICON_PALETTE_ALIASES[text];
    if (alias) {
        return alias;
    }
    if (exports.ICON_PALETTE_NAMES.includes(text)) {
        return text;
    }
    return undefined;
}
/** Vert si la clé est absente ou illisible. */
function activeColorOf(data) {
    return (parseActiveColor(data?.defaults?.ActiveColor) ?? {
        kind: "name",
        name: "green",
    });
}
/** Couleur palette des hôtes favoris (FavoriteHosts). Absent ou vide = pas de teinte dédiée. */
function repeatFavoriteHostsInList(data) {
    return data?.defaults?.RepeatFavoriteHostsInList === true;
}
function favoriteHostIconColorOf(data) {
    const raw = data?.defaults?.FavoriteHostIconColor;
    if (typeof raw !== "string") {
        return undefined;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
        return undefined;
    }
    return parseIconPaletteColor(trimmed) ?? undefined;
}
function rawDefaultsRecord(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return {};
    }
    return raw;
}
/** Ajoute les clés du catalogue absentes du fichier. Une clé déjà présente est conservée. */
function applyMissingDefaults(data, rawDefaults, options) {
    const raw = rawDefaultsRecord(rawDefaults);
    const defaults = { ...(data.defaults ?? {}) };
    let added = false;
    for (const [key, value] of Object.entries(exports.DEFAULT_SETTINGS)) {
        if (Object.prototype.hasOwnProperty.call(raw, key)) {
            continue;
        }
        defaults[key] =
            key === "HostScripts" && Array.isArray(value)
                ? value.map((item) => ({ ...item }))
                : Array.isArray(value)
                    ? [...value]
                    : typeof value === "object" && value !== null
                        ? { ...value }
                        : value;
        added = true;
    }
    // `local` toujours présent à l'écriture. Seed Documents seulement si la clé
    // manquait entièrement dans le fichier d'origine (pas si `local: []`).
    let local = data.local;
    if (!Array.isArray(local)) {
        local =
            options?.seedDefaultLocal === true
                ? exports.DEFAULT_LOCAL_SEED.map((entry) => ({ ...entry }))
                : [];
        added = true;
    }
    if (!added) {
        return { data, added: false };
    }
    return {
        data: { ...data, defaults, local },
        added: true,
    };
}
function normalizeFile(raw) {
    return normalizeFileWithMeta(raw).data;
}
function normalizeFileWithMeta(raw) {
    if (!raw || typeof raw !== "object") {
        return {
            data: { ...EMPTY_FILE },
            repairedPaths: false,
            migratedIconColorFilters: false,
            migratedHostSource: false,
        };
    }
    let source = raw;
    let migratedIconColorFilters = false;
    const rawDefaultsForMigrate = source.defaults;
    if (rawDefaultsForMigrate && Array.isArray(rawDefaultsForMigrate.IconColorFilters)) {
        const { filters, changed } = migrateLegacyIconColorFilters(rawDefaultsForMigrate.IconColorFilters);
        if (changed) {
            migratedIconColorFilters = true;
            source = {
                ...source,
                defaults: {
                    ...(source.defaults ?? {}),
                    IconColorFilters: filters,
                },
            };
        }
    }
    const foldersRaw = source.folders;
    // `folders` absent ou invalide : on garde quand même `local[]` (VirtualHost).
    const folders = {};
    const hostFolderSettings = {};
    if (foldersRaw && typeof foldersRaw === "object" && !Array.isArray(foldersRaw)) {
        for (const [host, value] of Object.entries(foldersRaw)) {
            const parsed = parseHostFoldersValue(value);
            if (parsed.items.length > 0 || parsed.settings) {
                folders[host] = parsed.items;
            }
            if (parsed.settings) {
                hostFolderSettings[host] = parsed.settings;
            }
        }
    }
    const rawDefaults = source.defaults;
    const legacyHostFolders = rawDefaults?.HostDefaultFolders;
    if (legacyHostFolders && typeof legacyHostFolders === "object") {
        for (const [host, value] of Object.entries(legacyHostFolders)) {
            if (/[*?]/.test(host) || typeof value !== "string") {
                continue;
            }
            if (hostFolderSettings[host]?.DefaultHostFolder !== undefined) {
                continue;
            }
            const trimmed = value.trim();
            hostFolderSettings[host] = {
                ...hostFolderSettings[host],
                DefaultHostFolder: trimmed ? trimmed : "",
            };
        }
    }
    const localRaw = source.local;
    const local = [];
    if (Array.isArray(localRaw)) {
        for (const item of localRaw) {
            if (!isLocalFolderEntry(item)) {
                continue;
            }
            try {
                const color = parseIconPaletteColor(item.color);
                local.push({
                    VirtualHost: item.VirtualHost.trim(),
                    path: assertLocalPath(item.path),
                    ...(item.label?.trim() ? { label: item.label.trim() } : {}),
                    ...(item.favorite === true ? { favorite: true } : {}),
                    ...(color ? { color } : {}),
                });
            }
            catch {
                // Entrée locale illisible : ignorée.
            }
        }
    }
    const defaults = normalizeDefaults(source.defaults);
    const globalDefault = defaults?.DefaultFolder;
    let repairedPaths = false;
    for (const [host, list] of Object.entries(folders)) {
        const projectsRoot = projectsRootForHost(host, folders, globalDefault);
        if (!projectsRoot) {
            continue;
        }
        folders[host] = list.map((entry) => {
            const pathFixed = repairPathUnderProjectsRoot(entry.path, projectsRoot);
            if (pathFixed === entry.path) {
                return entry;
            }
            repairedPaths = true;
            return { ...entry, path: pathFixed };
        });
    }
    let migratedHostSource = false;
    const hostKeys = new Set([
        ...Object.keys(folders),
        ...Object.keys(hostFolderSettings),
    ]);
    for (const key of hostKeys) {
        if (hostFolderSettings[key]?.Source?.trim()) {
            continue;
        }
        const settingsKey = Object.keys(hostFolderSettings).find((entry) => entry === key) ?? key;
        hostFolderSettings[settingsKey] = {
            ...(hostFolderSettings[settingsKey] ?? {}),
            Source: key,
        };
        migratedHostSource = true;
    }
    return {
        data: {
            folders,
            ...(Object.keys(hostFolderSettings).length > 0 ? { hostFolderSettings } : {}),
            ...(local.length > 0 ? { local } : {}),
            ...(defaults ? { defaults } : {}),
        },
        repairedPaths,
        migratedIconColorFilters,
        migratedHostSource,
    };
}
async function backupFoldersFileBeforeMigration(filePath, content, suffix) {
    await fs.writeFile(`${filePath}${suffix}`, content, "utf8");
}
let foldersCache;
let foldersInFlight;
function invalidateFoldersCache() {
    foldersCache = undefined;
}
function cachedFoldersFile() {
    const filePath = getFoldersConfigPath();
    if (foldersCache && foldersCache.path === filePath) {
        return foldersCache.data;
    }
    return undefined;
}
async function loadFoldersFile(filePath) {
    let content;
    try {
        content = await fs.readFile(filePath, "utf8");
    }
    catch (error) {
        const err = error;
        if (err.code === "ENOENT") {
            const data = { ...EMPTY_FILE };
            foldersCache = { path: filePath, data };
            return data;
        }
        throw error;
    }
    let parsed;
    try {
        parsed = JSON.parse(content);
    }
    catch {
        throw new Error(vscode.l10n.t("Invalid JSON file: {0}", filePath));
    }
    const { data, repairedPaths, migratedIconColorFilters, migratedHostSource } = normalizeFileWithMeta(parsed);
    const rawDefaults = parsed && typeof parsed === "object"
        ? parsed.defaults
        : undefined;
    const rawHadLocal = parsed !== null &&
        typeof parsed === "object" &&
        Object.prototype.hasOwnProperty.call(parsed, "local");
    const merged = applyMissingDefaults(data, rawDefaults, {
        seedDefaultLocal: !rawHadLocal,
    });
    foldersCache = { path: filePath, data: merged.data };
    const persistRepair = repairedPaths && !(0, devMode_1.isDevMode)();
    const persistIconFilterMigration = migratedIconColorFilters && !(0, devMode_1.isDevMode)();
    const persistHostSourceMigration = migratedHostSource && !(0, devMode_1.isDevMode)();
    if (merged.added ||
        persistRepair ||
        persistIconFilterMigration ||
        persistHostSourceMigration) {
        if (persistIconFilterMigration) {
            await backupFoldersFileBeforeMigration(filePath, content, exports.ICON_COLOR_FILTERS_BAK_SUFFIX);
        }
        if (persistHostSourceMigration) {
            try {
                await fs.access(`${filePath}${exports.HOST_SOURCE_BAK_SUFFIX}`);
            }
            catch {
                await backupFoldersFileBeforeMigration(filePath, content, exports.HOST_SOURCE_BAK_SUFFIX);
            }
        }
        await writeFoldersFile(merged.data);
    }
    return foldersCache.data;
}
async function readFoldersFile() {
    const filePath = getFoldersConfigPath();
    const cached = cachedFoldersFile();
    if (cached) {
        return cached;
    }
    if (!foldersInFlight) {
        foldersInFlight = loadFoldersFile(filePath).finally(() => {
            foldersInFlight = undefined;
        });
    }
    return foldersInFlight;
}
const DEFAULTS_KEY_ORDER = [
    "DefaultFolder",
    "DefaultHostFolder",
    "RecentLimit",
    "SortAlphabetical",
    "GroupSameName",
    "VirtualHostPosition",
    "LastFolder",
    "ArchiveParents",
    "ActiveColor",
    "HiddenHosts",
    "FavoriteHosts",
    "RepeatFavoriteHostsInList",
    "FavoriteHostIconColor",
    "HostIconColors",
    "IconColorFilters",
    "HostScripts",
    "ConnectWarmup",
    "ConnectWarmupAttempts",
    "ConnectWarmupDelayMs",
    "HostConnectWarmup",
];
function compareJsonName(a, b) {
    return a.localeCompare(b, "fr", { sensitivity: "base", numeric: true });
}
function folderSortLabel(entry) {
    const label = entry.label?.trim();
    if (label) {
        return label;
    }
    const normalized = entry.path.replace(/\\/g, "/").replace(/\/+$/, "");
    const parts = normalized.split("/");
    return parts[parts.length - 1] || entry.path;
}
/** Réordonne `defaults` par catégorie. `HostIconColors`, `IconColorFilters`, `HostScripts` et `HostConnectWarmup` gardent leur ordre d'exécution. */
function orderDefaultsForJson(defaults) {
    const source = defaults ?? {};
    const ordered = {};
    for (const key of DEFAULTS_KEY_ORDER) {
        if (Object.prototype.hasOwnProperty.call(source, key)) {
            ordered[key] = source[key];
        }
    }
    for (const [key, value] of Object.entries(source)) {
        if (!Object.prototype.hasOwnProperty.call(ordered, key)) {
            ordered[key] = value;
        }
    }
    return ordered;
}
/** Hôtes A-Z, dossiers A-Z, `local[]` par VirtualHost puis libellé. */
function tidyFoldersData(data) {
    const hostNames = [
        ...new Set([
            ...Object.keys(data.folders),
            ...Object.keys(data.hostFolderSettings ?? {}),
        ]),
    ].sort(compareJsonName);
    const folders = {};
    const hostFolderSettings = {};
    for (const host of hostNames) {
        const list = [...(data.folders[host] ?? [])].sort((a, b) => compareJsonName(folderSortLabel(a), folderSortLabel(b)));
        if (list.length > 0 || data.folders[host]) {
            folders[host] = list;
        }
        const settingsKey = Object.keys(data.hostFolderSettings ?? {}).find((key) => key === host) ??
            Object.keys(data.hostFolderSettings ?? {}).find((key) => (0, sshConfig_1.sameHost)(key, host));
        if (settingsKey && data.hostFolderSettings?.[settingsKey]) {
            hostFolderSettings[host] = { ...data.hostFolderSettings[settingsKey] };
        }
    }
    const local = [...(data.local ?? [])].sort((a, b) => {
        const byHost = compareJsonName(a.VirtualHost, b.VirtualHost);
        if (byHost !== 0) {
            return byHost;
        }
        return compareJsonName(folderSortLabel(a), folderSortLabel(b));
    });
    return {
        ...data,
        defaults: orderDefaultsForJson(data.defaults),
        folders,
        ...(Object.keys(hostFolderSettings).length > 0
            ? { hostFolderSettings }
            : {}),
        local,
    };
}
async function tidyFoldersFile() {
    const data = await readFoldersFile();
    await writeFoldersFile(tidyFoldersData(data));
}
async function writeFoldersFile(data) {
    const filePath = getFoldersConfigPath();
    (0, devMode_1.assertDevWritePath)(filePath);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await copySchemaNextToConfig(filePath);
    const complete = applyMissingDefaults(data, data.defaults).data;
    const local = complete.local ?? [];
    const payload = `${JSON.stringify({
        $schema: RELATIVE_SCHEMA,
        defaults: complete.defaults ?? { ...exports.DEFAULT_SETTINGS },
        local,
        folders: serializeFoldersForJson(complete),
    }, null, 2)}\n`;
    await fs.writeFile(filePath, payload, "utf8");
    // `complete.folders` est déjà normalisé (tableaux). Reparser perdrait `Source`
    // et `DefaultHostFolder`, stockés à part dans `hostFolderSettings`.
    foldersCache = { path: filePath, data: complete };
}
function defaultFolderPath(data) {
    const value = data.defaults?.DefaultFolder?.trim();
    return value || undefined;
}
/** Modèle d'ouverture au clic hôte : `folders.<alias>.DefaultHostFolder` prime sur le global. */
function defaultHostFolderTemplate(data, alias) {
    if (alias) {
        const override = hostDefaultFolderOverride(data, alias);
        if (override === false) {
            return undefined;
        }
        if (typeof override === "string") {
            return override;
        }
    }
    const value = data?.defaults?.DefaultHostFolder?.trim();
    return value || undefined;
}
/**
 * Remplace `USERNAME` dans le modèle par l'utilisateur SSH résolu.
 * Le placeholder `user` sert uniquement à valider le POSIX au chargement JSON.
 */
function expandDefaultHostFolderTemplate(template, sshUser) {
    const user = sshUser.trim() || os.userInfo().username;
    const expanded = template.replace(/USERNAME/g, user);
    return assertRemotePath(expanded);
}
function resolveDefaultHostFolder(data, alias, sshUser) {
    const template = defaultHostFolderTemplate(data, alias);
    if (!template) {
        return undefined;
    }
    return expandDefaultHostFolderTemplate(template, sshUser);
}
/** Vrai par défaut. `false` conserve l'ordre du fichier SSH config et du JSON. */
function sortAlphabetical(data) {
    return data?.defaults?.SortAlphabetical !== false;
}
/** Vrai par défaut. `false` laisse chaque dossier séparé dans la vue A-Z. */
function groupSameName(data) {
    return data?.defaults?.GroupSameName !== false;
}
/** Position des VirtualHost dans la vue par hôte (défaut : alphabet = mélangés). */
function virtualHostPosition(data) {
    const value = data?.defaults?.VirtualHostPosition;
    if (value === "top" || value === "bottom" || value === "alphabet") {
        return value;
    }
    return exports.DEFAULT_SETTINGS.VirtualHostPosition;
}
function compareHostRoots(a, b, data, options = {}) {
    if (!options.ignoreFavoritePin &&
        a.favorite !== b.favorite) {
        return a.favorite ? -1 : 1;
    }
    const position = virtualHostPosition(data);
    if (position === "top" && a.local !== b.local) {
        return Number(b.local) - Number(a.local);
    }
    if (position === "bottom" && a.local !== b.local) {
        return Number(a.local) - Number(b.local);
    }
    if (sortAlphabetical(data)) {
        const byName = (a.displayLabel ?? a.alias).localeCompare(b.displayLabel ?? b.alias, "fr", {
            sensitivity: "base",
            numeric: true,
        });
        if (byName !== 0) {
            return byName;
        }
    }
    else if (position === "alphabet" && a.local !== b.local) {
        return Number(a.local) - Number(b.local);
    }
    return Number(a.local) - Number(b.local);
}
function hiddenHostPatterns(data) {
    const list = data?.defaults?.HiddenHosts;
    return Array.isArray(list) ? list : [];
}
/** Libellés placés en fin de liste (ordre du tableau). Par défaut Projects puis _old. */
function lastFolderNames(data) {
    const list = data?.defaults?.LastFolder;
    return Array.isArray(list) ? list : [...exports.DEFAULT_SETTINGS.LastFolder];
}
/** Indice dans LastFolder, ou -1 si le libellé n'y figure pas (comparaison sans casse). */
function lastFolderRank(label, data) {
    const needle = label.trim();
    if (!needle) {
        return -1;
    }
    return lastFolderNames(data).findIndex((name) => name.localeCompare(needle, "fr", { sensitivity: "base" }) === 0);
}
function isLastFolderLabel(label, data) {
    return lastFolderRank(label, data) >= 0;
}
/** Noms de dossier parent considérés comme archive. Par défaut `_old` et `old`. */
function archiveParentNames(data) {
    const list = data?.defaults?.ArchiveParents;
    return Array.isArray(list) ? list : [...exports.DEFAULT_SETTINGS.ArchiveParents];
}
/** Nom du dossier parent immédiat (POSIX, `~` conservé). */
function pathParentName(folderPath) {
    const normalized = folderPath.replace(/\\/g, "/").replace(/\/+$/, "") || "/";
    if (normalized === "/" || normalized === "~") {
        return "";
    }
    const parent = path.posix.dirname(normalized);
    if (parent === "/" || parent === "." || parent === "") {
        return "";
    }
    return path.posix.basename(parent);
}
/**
 * Vrai si le dossier parent immédiat figure dans `defaults.ArchiveParents`
 * (comparaison sans casse). Ex. `/opt/docker/projects/_old/legacy`.
 */
function isArchiveFolderPath(folderPath, data) {
    const parent = pathParentName(folderPath);
    if (!parent) {
        return false;
    }
    return archiveParentNames(data).some((name) => name.localeCompare(parent, "fr", { sensitivity: "base" }) === 0);
}
const HOST_SCRIPT_WHEN = ["connect", "disconnect"];
function normalizeHostScriptEntry(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return undefined;
    }
    const rec = raw;
    if (typeof rec.host !== "string" || typeof rec.command !== "string") {
        return undefined;
    }
    const host = rec.host.trim();
    const command = rec.command.trim();
    if (!host || !command) {
        return undefined;
    }
    if (typeof rec.when !== "string" ||
        !HOST_SCRIPT_WHEN.includes(rec.when)) {
        return undefined;
    }
    return { host, when: rec.when, command };
}
function hostScriptEntries(data) {
    const list = data?.defaults?.HostScripts;
    if (Array.isArray(list)) {
        return list;
    }
    return exports.DEFAULT_SETTINGS.HostScripts.map((item) => ({ ...item }));
}
/** Entrées dont le motif `host` correspond à l'alias et au moment demandé. */
function hostScriptsForEvent(alias, when, data) {
    return hostScriptEntries(data).filter((entry) => entry.when === when && hostPatternMatches(entry.host, alias));
}
function hostPatternMatches(pattern, alias) {
    const trimmed = pattern.trim();
    if (!trimmed) {
        return false;
    }
    if (!/[*?]/.test(trimmed)) {
        return (0, sshConfig_1.sameHost)(trimmed, alias);
    }
    const escaped = trimmed
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".");
    return new RegExp(`^${escaped}$`, "i").test(alias);
}
/** Vrai si l'alias correspond à un motif de `defaults.HiddenHosts`. */
function isHostHidden(alias, data) {
    return hiddenHostPatterns(data).some((pattern) => hostPatternMatches(pattern, alias));
}
function favoriteHostNames(data) {
    const list = data?.defaults?.FavoriteHosts;
    return Array.isArray(list) ? list : [...exports.DEFAULT_SETTINGS.FavoriteHosts];
}
/** Vrai si l'alias figure dans `defaults.FavoriteHosts` (sans casse). */
function isFavoriteHost(alias, data) {
    return favoriteHostNames(data).some((name) => (0, sshConfig_1.sameHost)(name, alias));
}
function isFavoriteFolder(entry) {
    return entry?.favorite === true;
}
function visibleHostAliases(aliases, data) {
    return aliases.filter((alias) => !isHostHidden(alias, data));
}
function recentLimit(data) {
    const value = data.defaults?.RecentLimit;
    if (typeof value !== "number" || !Number.isFinite(value)) {
        return exports.DEFAULT_RECENT_LIMIT;
    }
    return Math.min(exports.MAX_RECENT_LIMIT, Math.max(1, Math.round(value)));
}
function labelFromDefaultFolder(remotePath, defaultFolder) {
    if (!defaultFolder) {
        return path.posix.basename(remotePath);
    }
    const normalizedDefault = defaultFolder.replace(/\/+$/, "");
    const normalizedPath = remotePath.replace(/\/+$/, "");
    if (normalizedPath === normalizedDefault) {
        return "";
    }
    const prefix = `${normalizedDefault}/`;
    if (normalizedPath.startsWith(prefix)) {
        return normalizedPath.slice(prefix.length);
    }
    return path.posix.basename(normalizedPath);
}
/** Ajoute plusieurs dossiers distants absents. Retourne le nombre ajouté. */
async function addFolderEntries(host, entries) {
    const data = await readFoldersFile();
    const key = existingHostKey(data, host) ?? host;
    const list = data.folders[key] ?? [];
    let added = 0;
    for (const entry of entries) {
        if (list.some((item) => item.path === entry.path)) {
            continue;
        }
        if (foldersForHost(data, key).some((item) => item.path === entry.path)) {
            continue;
        }
        list.push(entry);
        added += 1;
    }
    if (added === 0) {
        return 0;
    }
    data.folders[key] = list;
    if (!data.hostFolderSettings?.[key]?.Source?.trim()) {
        data.hostFolderSettings = {
            ...(data.hostFolderSettings ?? {}),
            [key]: {
                ...(data.hostFolderSettings?.[key] ?? {}),
                Source: data.hostFolderSettings?.[key]?.Source?.trim() || host,
            },
        };
    }
    await writeFoldersFile(data);
    return added;
}
/** Ajoute plusieurs dossiers locaux absents sous un VirtualHost. */
async function addLocalFolderEntries(virtualHost, entries) {
    const data = await readFoldersFile();
    const group = existingVirtualHostName(data, virtualHost) ?? virtualHost.trim();
    const list = data.local ?? [];
    let added = 0;
    for (const entry of entries) {
        const pathValue = assertLocalPath(entry.path);
        if (list.some((item) => (0, sshConfig_1.sameHost)(item.VirtualHost, group) &&
            sameLocalPath(item.path, pathValue))) {
            continue;
        }
        list.push({
            VirtualHost: group,
            path: pathValue,
            ...(entry.label?.trim() ? { label: entry.label.trim() } : {}),
        });
        added += 1;
    }
    if (added === 0) {
        return 0;
    }
    data.local = list;
    await writeFoldersFile(data);
    return added;
}
async function addFolderEntry(host, entry) {
    const data = await readFoldersFile();
    const key = existingHostKey(data, host) ?? host;
    if (foldersForHost(data, key).some((item) => item.path === entry.path)) {
        throw new Error(vscode.l10n.t("This folder is already registered for this host."));
    }
    const list = data.folders[key] ?? [];
    list.push(entry);
    data.folders[key] = list;
    if (!data.hostFolderSettings?.[key]?.Source?.trim()) {
        data.hostFolderSettings = {
            ...(data.hostFolderSettings ?? {}),
            [key]: {
                ...(data.hostFolderSettings?.[key] ?? {}),
                Source: data.hostFolderSettings?.[key]?.Source?.trim() || key,
            },
        };
    }
    await writeFoldersFile(data);
}
async function addLocalFolderEntry(entry) {
    const data = await readFoldersFile();
    const virtualHost = existingVirtualHostName(data, entry.VirtualHost) ?? entry.VirtualHost.trim();
    const pathValue = assertLocalPath(entry.path);
    if (localFoldersForHost(data, virtualHost).some((item) => sameLocalPath(item.path, pathValue))) {
        throw new Error(vscode.l10n.t("This local folder is already registered for this group."));
    }
    const list = data.local ?? [];
    list.push({
        VirtualHost: virtualHost,
        path: pathValue,
        ...(entry.label?.trim() ? { label: entry.label.trim() } : {}),
    });
    data.local = list;
    await writeFoldersFile(data);
}
async function renameFolderEntry(host, remotePath, label) {
    const data = await readFoldersFile();
    const key = existingHostKey(data, host);
    const list = key ? data.folders[key] ?? [] : [];
    const entry = list.find((item) => item.path === remotePath);
    if (!key || !entry) {
        throw new Error(vscode.l10n.t("Folder not found in configuration."));
    }
    const trimmed = label.trim();
    if (trimmed) {
        entry.label = trimmed;
    }
    else {
        delete entry.label;
    }
    await writeFoldersFile(data);
}
async function renameLocalFolderEntry(virtualHost, localPath, label) {
    const data = await readFoldersFile();
    const entry = data.local?.find((item) => (0, sshConfig_1.sameHost)(item.VirtualHost, virtualHost) &&
        sameLocalPath(item.path, localPath));
    if (!entry) {
        throw new Error(vscode.l10n.t("Local folder not found in configuration."));
    }
    const trimmed = label.trim();
    if (trimmed) {
        entry.label = trimmed;
    }
    else {
        delete entry.label;
    }
    await writeFoldersFile(data);
}
async function removeFolderEntry(host, remotePath) {
    const data = await readFoldersFile();
    const key = existingHostKey(data, host);
    if (!key) {
        return;
    }
    const list = data.folders[key] ?? [];
    data.folders[key] = list.filter((item) => item.path !== remotePath);
    if (data.folders[key].length === 0) {
        delete data.folders[key];
    }
    await writeFoldersFile(data);
}
async function removeLocalFolderEntry(virtualHost, localPath) {
    const data = await readFoldersFile();
    if (!data.local) {
        return;
    }
    data.local = data.local.filter((item) => !((0, sshConfig_1.sameHost)(item.VirtualHost, virtualHost) &&
        sameLocalPath(item.path, localPath)));
    // Conserve `local: []` pour ne pas re-semer Documents au prochain chargement.
    await writeFoldersFile(data);
}
/** Bascule `favorite` sur un dossier distant. Retourne le nouvel état. */
async function toggleFolderFavorite(host, remotePath) {
    const data = await readFoldersFile();
    const key = existingHostKey(data, host);
    const entry = key
        ? (data.folders[key] ?? []).find((item) => item.path === remotePath)
        : undefined;
    if (!key || !entry) {
        throw new Error(vscode.l10n.t("Folder not found in configuration."));
    }
    const next = entry.favorite !== true;
    if (next) {
        entry.favorite = true;
    }
    else {
        delete entry.favorite;
    }
    await writeFoldersFile(data);
    return next;
}
/** Bascule `favorite` sur un dossier local. Retourne le nouvel état. */
async function toggleLocalFolderFavorite(virtualHost, localPath) {
    const data = await readFoldersFile();
    const entry = data.local?.find((item) => (0, sshConfig_1.sameHost)(item.VirtualHost, virtualHost) &&
        sameLocalPath(item.path, localPath));
    if (!entry) {
        throw new Error(vscode.l10n.t("Local folder not found in configuration."));
    }
    const next = entry.favorite !== true;
    if (next) {
        entry.favorite = true;
    }
    else {
        delete entry.favorite;
    }
    await writeFoldersFile(data);
    return next;
}
/** Bascule un alias dans `defaults.FavoriteHosts`. Retourne le nouvel état. */
async function toggleHostFavorite(alias) {
    const data = await readFoldersFile();
    const defaults = { ...(data.defaults ?? {}) };
    const current = Array.isArray(defaults.FavoriteHosts)
        ? [...defaults.FavoriteHosts]
        : [];
    const index = current.findIndex((name) => (0, sshConfig_1.sameHost)(name, alias));
    let next;
    if (index >= 0) {
        current.splice(index, 1);
        next = false;
    }
    else {
        current.push(alias);
        next = true;
    }
    defaults.FavoriteHosts = current;
    data.defaults = defaults;
    await writeFoldersFile(data);
    return next;
}
async function seedFoldersFileFromExample(filePath) {
    (0, devMode_1.assertDevWritePath)(filePath);
    const raw = await fs.readFile(bundledExamplePath(), "utf8");
    const parsed = JSON.parse(raw);
    // L'exemple du dépôt pointe vers ../schemas/ pour l'éditeur.
    // Le fichier installé a le schéma copié dans le même dossier.
    parsed.$schema = RELATIVE_SCHEMA;
    const payload = `${JSON.stringify(parsed, null, 2)}\n`;
    await fs.writeFile(filePath, payload, { encoding: "utf8", flag: "wx" });
}
async function ensureFoldersFile() {
    if ((0, devMode_1.isDevMode)()) {
        return getFoldersConfigPath();
    }
    const filePath = getFoldersConfigPath();
    let jsonExists = true;
    try {
        await fs.access(filePath);
    }
    catch (error) {
        const err = error;
        if (err.code !== "ENOENT") {
            throw error;
        }
        jsonExists = false;
    }
    if (!jsonExists) {
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        try {
            await seedFoldersFileFromExample(filePath);
            invalidateFoldersCache();
        }
        catch (error) {
            const err = error;
            if (err.code === "EEXIST") {
                // Un autre lancement a créé le fichier : on garde cette copie.
            }
            else if (err.code === "ENOENT") {
                await writeFoldersFile({ ...EMPTY_FILE });
                return filePath;
            }
            else {
                throw error;
            }
        }
    }
    await copySchemaIfAbsent(filePath);
    return filePath;
}
//# sourceMappingURL=foldersConfig.js.map