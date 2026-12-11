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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSshConfigPath = getSshConfigPath;
exports.sameHost = sameHost;
exports.sshRemoteAuthority = sshRemoteAuthority;
exports.hostFromRemoteAuthority = hostFromRemoteAuthority;
exports.currentSshHost = currentSshHost;
exports.sameRemotePath = sameRemotePath;
exports.activeRemoteFolders = activeRemoteFolders;
exports.isActiveSshHost = isActiveSshHost;
exports.isActiveRemoteFolder = isActiveRemoteFolder;
exports.activeRemotePathForHost = activeRemotePathForHost;
exports.defaultFolderKnownOnHost = defaultFolderKnownOnHost;
exports.suggestedRemoteAddPath = suggestedRemoteAddPath;
exports.normalizePersistedHostCache = normalizePersistedHostCache;
exports.initHostCache = initHostCache;
exports.cachedHostAliases = cachedHostAliases;
exports.isCachedSshSource = isCachedSshSource;
exports.reloadHostAliases = reloadHostAliases;
exports.listHostAliases = listHostAliases;
exports.canonicalHostAlias = canonicalHostAlias;
exports.sshHostNameForHost = sshHostNameForHost;
exports.sshUserForHost = sshUserForHost;
const fs = __importStar(require("fs/promises"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const ssh_config_1 = __importDefault(require("ssh-config"));
const devMode_1 = require("./devMode");
function expandHome(filePath) {
    if (filePath === "~") {
        return os.homedir();
    }
    if (filePath.startsWith("~/") || filePath.startsWith("~\\")) {
        return path.join(os.homedir(), filePath.slice(2));
    }
    return filePath;
}
function getSshConfigPath() {
    if ((0, devMode_1.isDevMode)()) {
        return (0, devMode_1.devSshConfigPath)();
    }
    const custom = vscode.workspace
        .getConfiguration("remote.SSH")
        .get("configFile");
    if (custom && custom.trim()) {
        return expandHome(custom.trim());
    }
    return path.join(os.homedir(), ".ssh", "config");
}
function sameHost(a, b) {
    return a.toLowerCase() === b.toLowerCase();
}
function sshRemoteAuthority(alias) {
    const encoded = Buffer.from(JSON.stringify({ hostName: alias }), "utf8").toString("hex");
    return `ssh-remote+${encoded}`;
}
function hostFromRemoteAuthority(authority) {
    if (!authority) {
        return undefined;
    }
    let value = authority;
    if (value.includes("%")) {
        try {
            value = decodeURIComponent(value);
        }
        catch {
            // Autorité déjà décodée ou mal formée.
        }
    }
    const marker = "ssh-remote+";
    const markerAt = value.indexOf(marker);
    if (markerAt < 0) {
        return undefined;
    }
    value = value.slice(markerAt);
    const rest = value.slice(marker.length).split("@")[0];
    if (!rest) {
        return undefined;
    }
    if (/^[0-9a-fA-F]+$/.test(rest) && rest.length % 2 === 0) {
        try {
            const parsed = JSON.parse(Buffer.from(rest, "hex").toString("utf8"));
            if (typeof parsed.hostName === "string" && parsed.hostName.trim()) {
                return parsed.hostName.trim();
            }
        }
        catch {
            // Autorité non encodée en JSON hex, on utilise le texte brut.
        }
    }
    return rest;
}
function currentSshHost() {
    // Cursor bloque vscode.env.remoteAuthority derrière l'API proposée resolvers.
    const fromFolder = vscode.workspace.workspaceFolders?.find((folder) => folder.uri.scheme === "vscode-remote")?.uri.authority;
    return hostFromRemoteAuthority(fromFolder);
}
function normalizeRemotePath(value) {
    const collapsed = value.trim().replace(/\/+/g, "/");
    if (collapsed.length > 1 && collapsed.endsWith("/")) {
        return collapsed.slice(0, -1);
    }
    return collapsed;
}
function sameRemotePath(a, b) {
    return normalizeRemotePath(a) === normalizeRemotePath(b);
}
/** Dossiers distants ouverts dans cette fenêtre. */
function activeRemoteFolders() {
    const folders = vscode.workspace.workspaceFolders ?? [];
    const found = [];
    for (const folder of folders) {
        if (folder.uri.scheme !== "vscode-remote") {
            continue;
        }
        const host = hostFromRemoteAuthority(folder.uri.authority);
        if (!host) {
            continue;
        }
        found.push({ host, path: folder.uri.path });
    }
    return found;
}
function isActiveSshHost(alias) {
    const folders = activeRemoteFolders();
    if (folders.some((item) => sameHost(item.host, alias))) {
        return true;
    }
    if (folders.length > 0) {
        return false;
    }
    const host = currentSshHost();
    return host ? sameHost(host, alias) : false;
}
function isActiveRemoteFolder(alias, folderPath) {
    return activeRemoteFolders().some((item) => sameHost(item.host, alias) && sameRemotePath(item.path, folderPath));
}
/** Chemin du dossier distant ouvert pour cet alias dans la fenêtre courante. */
function activeRemotePathForHost(alias) {
    return activeRemoteFolders().find((item) => sameHost(item.host, alias))?.path;
}
/** Vrai si `candidate` est le chemin ouvert ou un parent d'un chemin connu sur l'hôte. */
function defaultFolderKnownOnHost(candidate, openPath, knownPaths = []) {
    const root = normalizeRemotePath(candidate).replace(/\/+$/, "") || "/";
    const isUnder = (raw) => {
        const path = normalizeRemotePath(raw).replace(/\/+$/, "") || "/";
        return path === root || path.startsWith(`${root}/`);
    };
    if (openPath?.trim() && isUnder(openPath.trim())) {
        return true;
    }
    return knownPaths.some((item) => item.trim() && isUnder(item.trim()));
}
/**
 * Chemin proposé à l'ajout (`+`) :
 * - `DefaultFolder` vide → dossier IDE ouvert pour l'hôte ;
 * - `DefaultFolder` connu sur l'hôte (ouvert ou déjà enregistré dessous) → DefaultFolder ;
 * - sinon → dossier IDE ouvert.
 * Le champ reste éditable librement.
 * (Connexion directe hôte : voir `DefaultHostFolder`, pas `DefaultFolder`.)
 */
function suggestedRemoteAddPath(defaultFolder, openPath, knownPaths = []) {
    const open = openPath?.trim()
        ? normalizeRemotePath(openPath.trim())
        : "";
    const fallback = defaultFolder?.trim()
        ? normalizeRemotePath(defaultFolder.trim())
        : "";
    if (!fallback) {
        return open;
    }
    if (defaultFolderKnownOnHost(fallback, open || undefined, knownPaths)) {
        return fallback;
    }
    return open;
}
function globToRegExp(pattern) {
    const escaped = pattern
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".");
    return new RegExp(`^${escaped}$`);
}
async function expandGlob(pattern) {
    if (!/[*?]/.test(pattern)) {
        try {
            await fs.access(pattern);
            return [pattern];
        }
        catch {
            return [];
        }
    }
    const dir = path.dirname(pattern);
    const base = path.basename(pattern);
    let names;
    try {
        names = await fs.readdir(dir);
    }
    catch {
        return [];
    }
    const re = globToRegExp(base);
    return names
        .filter((name) => re.test(name))
        .map((name) => path.join(dir, name))
        .sort();
}
async function readWithIncludes(filePath, seen, includePatterns) {
    const resolved = path.resolve(filePath);
    if (seen.has(resolved)) {
        return "";
    }
    seen.add(resolved);
    let content;
    try {
        content = await fs.readFile(resolved, "utf8");
    }
    catch {
        return "";
    }
    const dir = path.dirname(resolved);
    const lines = [];
    for (const line of content.split(/\r?\n/)) {
        const match = /^\s*Include\s+(.+)$/i.exec(line);
        if (!match) {
            lines.push(line);
            continue;
        }
        const raw = match[1].trim().replace(/^["']|["']$/g, "");
        const expanded = expandHome(raw);
        const pattern = path.isAbsolute(expanded)
            ? expanded
            : path.join(dir, expanded);
        includePatterns.push(pattern);
        const files = await expandGlob(pattern);
        for (const included of files) {
            lines.push(await readWithIncludes(included, seen, includePatterns));
        }
    }
    return lines.join("\n");
}
function isConcreteHostAlias(alias) {
    return alias.length > 0 && !alias.startsWith("!") && !/[*?]/.test(alias);
}
function hostPatterns(value) {
    if (typeof value === "string") {
        return value.split(/\s+/).filter(Boolean);
    }
    if (Array.isArray(value)) {
        return value
            .map((part) => {
            if (typeof part === "string") {
                return part;
            }
            if (part && typeof part === "object" && "val" in part) {
                const token = part.val;
                return typeof token === "string" ? token : "";
            }
            return "";
        })
            .filter((alias) => alias.length > 0);
    }
    return [];
}
const HOST_STATE_KEY = "hostAliasesCache";
let hostMemento;
let aliasesCache;
let reloadInFlight;
/** Valide et normalise un cache hôtes persisté (stamps + includes). */
function normalizePersistedHostCache(raw, configPath) {
    if (!raw || typeof raw !== "object") {
        return undefined;
    }
    const data = raw;
    if (data.path !== configPath || !Array.isArray(data.aliases)) {
        return undefined;
    }
    const aliases = data.aliases.filter((alias) => typeof alias === "string" && alias.length > 0);
    const stamps = [];
    if (Array.isArray(data.stamps)) {
        for (const item of data.stamps) {
            if (item &&
                typeof item === "object" &&
                typeof item.path === "string" &&
                item.path.length > 0 &&
                typeof item.mtimeMs === "number" &&
                Number.isFinite(item.mtimeMs)) {
                stamps.push({
                    path: item.path,
                    mtimeMs: item.mtimeMs,
                });
            }
        }
    }
    const includePatterns = Array.isArray(data.includePatterns)
        ? data.includePatterns.filter((pattern) => typeof pattern === "string" && pattern.length > 0)
        : [];
    return {
        path: data.path,
        stamps,
        includePatterns,
        aliases,
    };
}
function initHostCache(state) {
    if ((0, devMode_1.isDevMode)()) {
        hostMemento = undefined;
        aliasesCache = undefined;
        return;
    }
    hostMemento = state;
    const restored = normalizePersistedHostCache(state.get(HOST_STATE_KEY), getSshConfigPath());
    if (!restored) {
        return;
    }
    aliasesCache = restored;
}
function persistHostCache() {
    if ((0, devMode_1.isDevMode)() || !hostMemento || !aliasesCache) {
        return;
    }
    void hostMemento.update(HOST_STATE_KEY, {
        path: aliasesCache.path,
        aliases: aliasesCache.aliases,
        stamps: aliasesCache.stamps,
        includePatterns: aliasesCache.includePatterns,
    });
}
function cachedHostAliases() {
    const configPath = getSshConfigPath();
    if (aliasesCache && aliasesCache.path === configPath) {
        return aliasesCache.aliases;
    }
    return undefined;
}
function isCachedSshSource(filePath) {
    const resolved = path.resolve(filePath);
    if (path.resolve(getSshConfigPath()) === resolved) {
        return true;
    }
    return Boolean(aliasesCache?.stamps.some((item) => item.path === resolved));
}
async function stampFiles(paths) {
    const stamps = [];
    for (const filePath of paths) {
        try {
            stamps.push({
                path: filePath,
                mtimeMs: (await fs.stat(filePath)).mtimeMs,
            });
        }
        catch {
            // Fichier disparu : le prochain parse le verra.
        }
    }
    return stamps;
}
async function cacheIsFresh(cache, configPath) {
    if (cache.path !== configPath) {
        return false;
    }
    const resolvedConfig = path.resolve(configPath);
    try {
        const mtimeMs = (await fs.stat(configPath)).mtimeMs;
        const main = cache.stamps.find((item) => item.path === resolvedConfig);
        if (!main || main.mtimeMs !== mtimeMs) {
            return false;
        }
    }
    catch {
        return cache.stamps.length === 0;
    }
    const expected = new Set(cache.stamps.map((item) => item.path));
    for (const pattern of cache.includePatterns) {
        for (const included of await expandGlob(pattern)) {
            if (!expected.has(path.resolve(included))) {
                return false;
            }
        }
    }
    for (const item of cache.stamps) {
        try {
            if ((await fs.stat(item.path)).mtimeMs !== item.mtimeMs) {
                return false;
            }
        }
        catch {
            return false;
        }
    }
    return true;
}
async function reloadHostAliases() {
    if (!reloadInFlight) {
        reloadInFlight = parseHostAliases().finally(() => {
            reloadInFlight = undefined;
        });
    }
    return reloadInFlight;
}
async function listHostAliases() {
    const cached = cachedHostAliases();
    if (cached) {
        return cached;
    }
    return reloadHostAliases();
}
async function parseHostAliases() {
    const configPath = getSshConfigPath();
    const previous = aliasesCache;
    if (aliasesCache &&
        aliasesCache.stamps.length > 0 &&
        (await cacheIsFresh(aliasesCache, configPath))) {
        return aliasesCache.aliases;
    }
    const seen = new Set();
    const includePatterns = [];
    const content = await readWithIncludes(configPath, seen, includePatterns);
    const stamps = await stampFiles(seen);
    if (!content.trim()) {
        let readable = false;
        try {
            readable = (await fs.stat(configPath)).size >= 0;
        }
        catch {
            readable = false;
        }
        if (!readable && previous?.aliases.length) {
            return previous.aliases;
        }
        aliasesCache = { path: configPath, stamps, includePatterns, aliases: [] };
        persistHostCache();
        return [];
    }
    const parsed = ssh_config_1.default.parse(content);
    const aliases = [];
    const seenAliases = new Set();
    for (const section of parsed) {
        if (section.type !== ssh_config_1.default.DIRECTIVE) {
            continue;
        }
        if (section.param.toLowerCase() !== "host") {
            continue;
        }
        for (const alias of hostPatterns(section.value)) {
            if (!isConcreteHostAlias(alias)) {
                continue;
            }
            const key = alias.toLowerCase();
            if (seenAliases.has(key)) {
                continue;
            }
            seenAliases.add(key);
            aliases.push(alias);
        }
    }
    aliasesCache = { path: configPath, stamps, includePatterns, aliases };
    persistHostCache();
    return aliases;
}
async function canonicalHostAlias(name) {
    const aliases = await listHostAliases();
    return aliases.find((alias) => sameHost(alias, name)) ?? name;
}
async function computeHostSection(alias) {
    const host = await canonicalHostAlias(alias);
    const configPath = getSshConfigPath();
    const seen = new Set();
    const includePatterns = [];
    const content = await readWithIncludes(configPath, seen, includePatterns);
    if (!content.trim()) {
        return undefined;
    }
    const parsed = ssh_config_1.default.parse(content);
    return parsed.compute(host);
}
/** HostName résolu pour l'alias (directive `HostName`, sinon l'alias). */
async function sshHostNameForHost(alias) {
    const resolved = await computeHostSection(alias);
    if (typeof resolved?.HostName === "string" && resolved.HostName.trim()) {
        return resolved.HostName.trim();
    }
    return canonicalHostAlias(alias);
}
/** Utilisateur SSH pour l'alias (directive `User`, sinon login local). */
async function sshUserForHost(alias) {
    const resolved = await computeHostSection(alias);
    if (typeof resolved?.User === "string" && resolved.User.trim()) {
        return resolved.User.trim();
    }
    return os.userInfo().username;
}
//# sourceMappingURL=sshConfig.js.map