import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import * as vscode from "vscode";
import SSHConfig from "ssh-config";
import { devSshConfigPath, isDevMode } from "./devMode";

function expandHome(filePath: string): string {
  if (filePath === "~") {
    return os.homedir();
  }
  if (filePath.startsWith("~/") || filePath.startsWith("~\\")) {
    return path.join(os.homedir(), filePath.slice(2));
  }
  return filePath;
}

export function getSshConfigPath(): string {
  if (isDevMode()) {
    return devSshConfigPath();
  }
  const custom = vscode.workspace
    .getConfiguration("remote.SSH")
    .get<string>("configFile");
  if (custom && custom.trim()) {
    return expandHome(custom.trim());
  }
  return path.join(os.homedir(), ".ssh", "config");
}

export function sameHost(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

export function sshRemoteAuthority(alias: string): string {
  const encoded = Buffer.from(JSON.stringify({ hostName: alias }), "utf8").toString(
    "hex"
  );
  return `ssh-remote+${encoded}`;
}

export function hostFromRemoteAuthority(
  authority: string | undefined
): string | undefined {
  if (!authority) {
    return undefined;
  }
  let value = authority;
  if (value.includes("%")) {
    try {
      value = decodeURIComponent(value);
    } catch {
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
      const parsed = JSON.parse(Buffer.from(rest, "hex").toString("utf8")) as {
        hostName?: unknown;
      };
      if (typeof parsed.hostName === "string" && parsed.hostName.trim()) {
        return parsed.hostName.trim();
      }
    } catch {
      // Autorité non encodée en JSON hex, on utilise le texte brut.
    }
  }
  return rest;
}

export function currentSshHost(): string | undefined {
  // Cursor bloque vscode.env.remoteAuthority derrière l'API proposée resolvers.
  const fromFolder = vscode.workspace.workspaceFolders?.find(
    (folder) => folder.uri.scheme === "vscode-remote"
  )?.uri.authority;
  return hostFromRemoteAuthority(fromFolder);
}

export type ActiveRemoteFolder = {
  host: string;
  path: string;
};

function normalizeRemotePath(value: string): string {
  const collapsed = value.trim().replace(/\/+/g, "/");
  if (collapsed.length > 1 && collapsed.endsWith("/")) {
    return collapsed.slice(0, -1);
  }
  return collapsed;
}

export function sameRemotePath(a: string, b: string): boolean {
  return normalizeRemotePath(a) === normalizeRemotePath(b);
}

/** Dossiers distants ouverts dans cette fenêtre. */
export function activeRemoteFolders(): ActiveRemoteFolder[] {
  const folders = vscode.workspace.workspaceFolders ?? [];
  const found: ActiveRemoteFolder[] = [];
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

export function isActiveSshHost(alias: string): boolean {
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

export function isActiveRemoteFolder(alias: string, folderPath: string): boolean {
  return activeRemoteFolders().some(
    (item) => sameHost(item.host, alias) && sameRemotePath(item.path, folderPath)
  );
}

/** Chemin du dossier distant ouvert pour cet alias dans la fenêtre courante. */
export function activeRemotePathForHost(alias: string): string | undefined {
  return activeRemoteFolders().find((item) => sameHost(item.host, alias))?.path;
}

/** Vrai si `candidate` est le chemin ouvert ou un parent d'un chemin connu sur l'hôte. */
export function defaultFolderKnownOnHost(
  candidate: string,
  openPath: string | undefined,
  knownPaths: readonly string[] = []
): boolean {
  const root = normalizeRemotePath(candidate).replace(/\/+$/, "") || "/";
  const isUnder = (raw: string): boolean => {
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
export function suggestedRemoteAddPath(
  defaultFolder: string | undefined,
  openPath: string | undefined,
  knownPaths: readonly string[] = []
): string {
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

function globToRegExp(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`);
}

async function expandGlob(pattern: string): Promise<string[]> {
  if (!/[*?]/.test(pattern)) {
    try {
      await fs.access(pattern);
      return [pattern];
    } catch {
      return [];
    }
  }

  const dir = path.dirname(pattern);
  const base = path.basename(pattern);
  let names: string[];
  try {
    names = await fs.readdir(dir);
  } catch {
    return [];
  }
  const re = globToRegExp(base);
  return names
    .filter((name) => re.test(name))
    .map((name) => path.join(dir, name))
    .sort();
}

async function readWithIncludes(
  filePath: string,
  seen: Set<string>,
  includePatterns: string[]
): Promise<string> {
  const resolved = path.resolve(filePath);
  if (seen.has(resolved)) {
    return "";
  }
  seen.add(resolved);

  let content: string;
  try {
    content = await fs.readFile(resolved, "utf8");
  } catch {
    return "";
  }

  const dir = path.dirname(resolved);
  const lines: string[] = [];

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

function isConcreteHostAlias(alias: string): boolean {
  return alias.length > 0 && !alias.startsWith("!") && !/[*?]/.test(alias);
}

function hostPatterns(value: unknown): string[] {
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
          const token = (part as { val: unknown }).val;
          return typeof token === "string" ? token : "";
        }
        return "";
      })
      .filter((alias) => alias.length > 0);
  }
  return [];
}

type FileStamp = { path: string; mtimeMs: number };

type AliasesCache = {
  path: string;
  stamps: FileStamp[];
  includePatterns: string[];
  aliases: string[];
};

type PersistedHostCache = {
  path: string;
  aliases: string[];
  stamps?: FileStamp[];
  includePatterns?: string[];
};

const HOST_STATE_KEY = "hostAliasesCache";

let hostMemento: vscode.Memento | undefined;
let aliasesCache: AliasesCache | undefined;
let reloadInFlight: Promise<string[]> | undefined;

/** Valide et normalise un cache hôtes persisté (stamps + includes). */
export function normalizePersistedHostCache(
  raw: unknown,
  configPath: string
): AliasesCache | undefined {
  if (!raw || typeof raw !== "object") {
    return undefined;
  }
  const data = raw as PersistedHostCache;
  if (data.path !== configPath || !Array.isArray(data.aliases)) {
    return undefined;
  }
  const aliases = data.aliases.filter(
    (alias): alias is string => typeof alias === "string" && alias.length > 0
  );
  const stamps: FileStamp[] = [];
  if (Array.isArray(data.stamps)) {
    for (const item of data.stamps) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as FileStamp).path === "string" &&
        (item as FileStamp).path.length > 0 &&
        typeof (item as FileStamp).mtimeMs === "number" &&
        Number.isFinite((item as FileStamp).mtimeMs)
      ) {
        stamps.push({
          path: (item as FileStamp).path,
          mtimeMs: (item as FileStamp).mtimeMs,
        });
      }
    }
  }
  const includePatterns = Array.isArray(data.includePatterns)
    ? data.includePatterns.filter(
        (pattern): pattern is string =>
          typeof pattern === "string" && pattern.length > 0
      )
    : [];
  return {
    path: data.path,
    stamps,
    includePatterns,
    aliases,
  };
}

export function initHostCache(state: vscode.Memento): void {
  if (isDevMode()) {
    hostMemento = undefined;
    aliasesCache = undefined;
    return;
  }
  hostMemento = state;
  const restored = normalizePersistedHostCache(
    state.get<PersistedHostCache>(HOST_STATE_KEY),
    getSshConfigPath()
  );
  if (!restored) {
    return;
  }
  aliasesCache = restored;
}

function persistHostCache(): void {
  if (isDevMode() || !hostMemento || !aliasesCache) {
    return;
  }
  void hostMemento.update(HOST_STATE_KEY, {
    path: aliasesCache.path,
    aliases: aliasesCache.aliases,
    stamps: aliasesCache.stamps,
    includePatterns: aliasesCache.includePatterns,
  } satisfies PersistedHostCache);
}

export function cachedHostAliases(): string[] | undefined {
  const configPath = getSshConfigPath();
  if (aliasesCache && aliasesCache.path === configPath) {
    return aliasesCache.aliases;
  }
  return undefined;
}

export function isCachedSshSource(filePath: string): boolean {
  const resolved = path.resolve(filePath);
  if (path.resolve(getSshConfigPath()) === resolved) {
    return true;
  }
  return Boolean(
    aliasesCache?.stamps.some((item) => item.path === resolved)
  );
}

async function stampFiles(paths: Iterable<string>): Promise<FileStamp[]> {
  const stamps: FileStamp[] = [];
  for (const filePath of paths) {
    try {
      stamps.push({
        path: filePath,
        mtimeMs: (await fs.stat(filePath)).mtimeMs,
      });
    } catch {
      // Fichier disparu : le prochain parse le verra.
    }
  }
  return stamps;
}

async function cacheIsFresh(
  cache: AliasesCache,
  configPath: string
): Promise<boolean> {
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
  } catch {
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
    } catch {
      return false;
    }
  }
  return true;
}

export async function reloadHostAliases(): Promise<string[]> {
  if (!reloadInFlight) {
    reloadInFlight = parseHostAliases().finally(() => {
      reloadInFlight = undefined;
    });
  }
  return reloadInFlight;
}

export async function listHostAliases(): Promise<string[]> {
  const cached = cachedHostAliases();
  if (cached) {
    return cached;
  }
  return reloadHostAliases();
}

async function parseHostAliases(): Promise<string[]> {
  const configPath = getSshConfigPath();
  const previous = aliasesCache;
  if (
    aliasesCache &&
    aliasesCache.stamps.length > 0 &&
    (await cacheIsFresh(aliasesCache, configPath))
  ) {
    return aliasesCache.aliases;
  }

  const seen = new Set<string>();
  const includePatterns: string[] = [];
  const content = await readWithIncludes(configPath, seen, includePatterns);
  const stamps = await stampFiles(seen);
  if (!content.trim()) {
    let readable = false;
    try {
      readable = (await fs.stat(configPath)).size >= 0;
    } catch {
      readable = false;
    }
    if (!readable && previous?.aliases.length) {
      return previous.aliases;
    }
    aliasesCache = { path: configPath, stamps, includePatterns, aliases: [] };
    persistHostCache();
    return [];
  }

  const parsed = SSHConfig.parse(content);
  const aliases: string[] = [];
  const seenAliases = new Set<string>();

  for (const section of parsed) {
    if (section.type !== SSHConfig.DIRECTIVE) {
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

export async function canonicalHostAlias(name: string): Promise<string> {
  const aliases = await listHostAliases();
  return aliases.find((alias) => sameHost(alias, name)) ?? name;
}

async function computeHostSection(
  alias: string
): Promise<ReturnType<typeof SSHConfig.prototype.compute> | undefined> {
  const host = await canonicalHostAlias(alias);
  const configPath = getSshConfigPath();
  const seen = new Set<string>();
  const includePatterns: string[] = [];
  const content = await readWithIncludes(configPath, seen, includePatterns);
  if (!content.trim()) {
    return undefined;
  }
  const parsed = SSHConfig.parse(content);
  return parsed.compute(host);
}

/** HostName résolu pour l'alias (directive `HostName`, sinon l'alias). */
export async function sshHostNameForHost(alias: string): Promise<string> {
  const resolved = await computeHostSection(alias);
  if (typeof resolved?.HostName === "string" && resolved.HostName.trim()) {
    return resolved.HostName.trim();
  }
  return canonicalHostAlias(alias);
}

/** Utilisateur SSH pour l'alias (directive `User`, sinon login local). */
export async function sshUserForHost(alias: string): Promise<string> {
  const resolved = await computeHostSection(alias);
  if (typeof resolved?.User === "string" && resolved.User.trim()) {
    return resolved.User.trim();
  }
  return os.userInfo().username;
}
