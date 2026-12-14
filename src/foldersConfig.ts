import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import * as vscode from "vscode";
import { assertDevWritePath, devFoldersConfigPath, isDevMode } from "./devMode";
import { sameHost } from "./sshConfig";

export interface FolderEntry {
  label?: string;
  path: string;
  /** Favori : en tête sous l'hôte et en tête du tri en vue A-Z (une seule entrée). */
  favorite?: boolean;
  /** Couleur de palette pour l'icône (nom du catalogue). */
  color?: IconPaletteName;
}

/** Dossier local du poste de base, rangé sous un serveur virtuel. */
export interface LocalFolderEntry {
  VirtualHost: string;
  path: string;
  label?: string;
  favorite?: boolean;
  color?: IconPaletteName;
}

export const DEFAULT_RECENT_LIMIT = 20;
export const MAX_RECENT_LIMIT = 100;

/**
 * Clés écrites dans `defaults` lorsqu'elles manquent dans ssh-folders.json.
 * Chaque nouveau réglage s'ajoute ici, dans le schéma et dans l'exemple.
 * `DefaultFolder: ""` = placeholder documentaire (ignoré à l'exécution tant que vide).
 * `DefaultHostFolder: ""` = pas de dossier au clic hôte ; sinon chemin POSIX avec `USERNAME`.
 */
export const DEFAULT_SETTINGS = {
  DefaultFolder: "",
  DefaultHostFolder: "/home/USERNAME",
  /** Dossier local proposé au scan (action « Scanner un dossier », branche Local). */
  DefaultLocalScanFolder: "~/Documents",
  RecentLimit: DEFAULT_RECENT_LIMIT,
  ActiveColor: "green",
  SortAlphabetical: true,
  GroupSameName: true,
  HiddenHosts: [] as string[],
  FavoriteHosts: [] as string[],
  LastFolder: ["Projects", "_old"] as string[],
  ArchiveParents: ["_old", "old"] as string[],
  /** Position des VirtualHost dans la vue par hôte : top | bottom | alphabet. */
  VirtualHostPosition: "alphabet",
  HostIconColors: {} as Record<string, IconPaletteName>,
  IconColorFilters: [] as IconColorFilter[],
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
  ] as HostScriptEntry[],
  /**
   * Avant Remote-SSH : sondes `ssh` locales pour établir le routage (VPN, bastion…).
   * `HostConnectWarmup` par motif prime sur cette valeur.
   */
  ConnectWarmup: false,
  ConnectWarmupAttempts: 2,
  ConnectWarmupDelayMs: 1500,
  HostConnectWarmup: {} as Record<string, boolean>,
} as const;

export const MAX_CONNECT_WARMUP_ATTEMPTS = 5;
export const MAX_CONNECT_WARMUP_DELAY_MS = 60_000;

export type IconColorFilterScope = "host" | "folder";

export interface IconColorFilter {
  scope: IconColorFilterScope;
  color: IconPaletteName;
  name?: string;
  /** Motif sur le champ `label` de l'entrée dossier (`scope` `folder` uniquement). */
  label?: string;
  path?: string;
  favorite?: boolean;
  archive?: boolean;
}

export type HostScriptWhen = "connect" | "disconnect";

/** Commande locale exécutée à la connexion ou à la déconnexion SSH (fenêtre de base). */
export interface HostScriptEntry {
  /** Alias Host exact, ou motif `*` / `?` (`*` = tous les hôtes). */
  host: string;
  when: HostScriptWhen;
  /** Commande shell (PATH du poste local). */
  command: string;
}

export const VIRTUAL_HOST_POSITIONS = ["alphabet", "top", "bottom"] as const;
export type VirtualHostPosition = (typeof VIRTUAL_HOST_POSITIONS)[number];

/** Proposition initiale si `local` est absent du JSON (pas si `local: []` explicite). */
export const DEFAULT_LOCAL_SEED: LocalFolderEntry[] = [
  {
    VirtualHost: "local",
    path: "~/Documents",
    label: "Documents",
  },
];

export const ACTIVE_COLOR_NAMES = [
  "green",
  "blue",
  "orange",
  "red",
  "purple",
  "yellow",
] as const;

/** Noms de palette pour les icônes (JSON). `grey` ≈ archive au repos ; l’archive système prime toujours. */
export const ICON_PALETTE_NAMES = [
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
] as const;

export type IconPaletteName = (typeof ICON_PALETTE_NAMES)[number];

export type ActiveColorName = (typeof ACTIVE_COLOR_NAMES)[number];

export type ActiveColor =
  | { kind: "name"; name: ActiveColorName }
  | { kind: "hex"; hex: string };

const ACTIVE_COLOR_ALIASES: Record<string, ActiveColorName> = {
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

const ICON_PALETTE_ALIASES: Record<string, IconPaletteName> = {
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

export interface FolderDefaults {
  DefaultFolder?: string;
  /** Ouverture au clic hôte (même / nouvelle fenêtre) ; `USERNAME` = User SSH. Vide = désactivé. */
  DefaultHostFolder?: string;
  /** Chemin local proposé au scan sous un VirtualHost ; vide = catalogue (`~/Documents`). */
  DefaultLocalScanFolder?: string;
  RecentLimit?: number;
  ActiveColor?: string;
  SortAlphabetical?: boolean;
  GroupSameName?: boolean;
  HiddenHosts?: string[];
  /** Alias Host / VirtualHost épinglés en tête de la vue par hôte. */
  FavoriteHosts?: string[];
  LastFolder?: string[];
  /** Noms de dossier parent qui marquent une entrée comme archive (grisée, fin de liste). */
  ArchiveParents?: string[];
  /** Position des VirtualHost vs hôtes SSH dans la vue par hôte. */
  VirtualHostPosition?: VirtualHostPosition;
  HostIconColors?: Record<string, IconPaletteName>;
  IconColorFilters?: IconColorFilter[];
  /** Couleur d'icône pour les alias dans FavoriteHosts (avant HostIconColors et IconColorFilters). */
  FavoriteHostIconColor?: string;
  /** Dupliquer les hôtes favoris : épingle + position normale dans la liste. */
  RepeatFavoriteHostsInList?: boolean;
  /** Scripts locaux à la connexion / déconnexion SSH (Remote-SSH). */
  HostScripts?: HostScriptEntry[];
  /** Sondes SSH avant ouverture Remote-SSH (routage lent). */
  ConnectWarmup?: boolean;
  ConnectWarmupAttempts?: number;
  ConnectWarmupDelayMs?: number;
  /** Par alias ou motif : active ou désactive le warmup pour cet hôte. */
  HostConnectWarmup?: Record<string, boolean>;
  [key: string]: unknown;
}

/** Réglages d'un alias sous `folders.<host>` (forme objet JSON). */
export interface HostFolderSettings {
  DefaultHostFolder?: string;
  /** Alias SSH / Remote Explorer. Absent = la clé JSON fait foi. */
  Source?: string;
}

export interface FoldersFile {
  $schema?: string;
  defaults?: FolderDefaults;
  folders: Record<string, FolderEntry[]>;
  /** Extrait de `folders.<alias>` objet ou migration legacy. */
  hostFolderSettings?: Record<string, HostFolderSettings>;
  local?: LocalFolderEntry[];
}

const EMPTY_FILE: FoldersFile = { folders: {} };
const RELATIVE_SCHEMA = "./remote-folders.schema.json";

function bundledExamplePath(): string {
  return path.join(__dirname, "..", "examples", "ssh-folders.example.json");
}

function bundledSchemaPath(): string {
  return path.join(__dirname, "..", "schemas", "remote-folders.schema.json");
}

async function copySchemaNextToConfig(configPath: string): Promise<void> {
  if (isDevMode()) {
    return;
  }
  const dest = path.join(path.dirname(configPath), "remote-folders.schema.json");
  await fs.copyFile(bundledSchemaPath(), dest);
}

/** Copie le schéma seulement s'il n'est pas déjà à côté du JSON. */
async function copySchemaIfAbsent(configPath: string): Promise<void> {
  if (isDevMode()) {
    return;
  }
  const dest = path.join(path.dirname(configPath), "remote-folders.schema.json");
  try {
    await fs.copyFile(bundledSchemaPath(), dest, fs.constants.COPYFILE_EXCL);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "EEXIST" || err.code === "ENOENT") {
      return;
    }
    throw error;
  }
}

function expandHome(filePath: string): string {
  if (filePath === "~") {
    return os.homedir();
  }
  if (filePath.startsWith("~/") || filePath.startsWith("~\\")) {
    return path.join(os.homedir(), filePath.slice(2));
  }
  return filePath;
}

export function getFoldersConfigPath(): string {
  if (isDevMode()) {
    return devFoldersConfigPath();
  }
  const custom = vscode.workspace
    .getConfiguration("sshFolders")
    .get<string>("configPath");
  if (custom && custom.trim()) {
    return expandHome(custom.trim());
  }
  return path.join(os.homedir(), ".ssh", "extensions", "ssh-folders.json");
}

function pathBaseName(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/").replace(/\/+$/, "");
  return path.posix.basename(normalized) || filePath;
}

export function folderLabel(entry: FolderEntry | LocalFolderEntry): string {
  if (entry.label && entry.label.trim()) {
    return entry.label.trim();
  }
  return pathBaseName(entry.path);
}

export function assertRemotePath(remotePath: string): string {
  const trimmed = remotePath.trim();
  if (!trimmed.startsWith("/")) {
    throw new Error(
      vscode.l10n.t("Remote path must be absolute (start with /).")
    );
  }
  if (trimmed.includes("~")) {
    throw new Error(
      vscode.l10n.t("Remote path must not contain ~.")
    );
  }
  return trimmed;
}

/** Conserve ~ dans le JSON ; le chemin résolu doit être absolu. */
export function assertLocalPath(localPath: string): string {
  const trimmed = localPath.trim();
  if (!trimmed) {
    throw new Error(vscode.l10n.t("Local path cannot be empty."));
  }
  const expanded = expandHome(trimmed);
  if (!path.isAbsolute(expanded)) {
    throw new Error(
      vscode.l10n.t(
        "Local path must be absolute or start with ~ (e.g. ~/Documents/Projects)."
      )
    );
  }
  return trimmed;
}

export function expandLocalPath(localPath: string): string {
  return path.normalize(expandHome(localPath.trim()));
}

/** Affiche un chemin local avec ~ si sous le home (ex. ~/Documents). */
export function toTildePath(localPath: string): string {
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
export async function listLocalSubdirectories(
  localPath: string
): Promise<string[]> {
  const absolute = expandLocalPath(localPath);
  let entries;
  try {
    entries = await fs.readdir(absolute, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
}

export function sameLocalPath(a: string, b: string): boolean {
  return expandLocalPath(a) === expandLocalPath(b);
}

/** Dossier projects d'un hôte (libellé Projects, chemin se terminant par /projects, ou DefaultFolder). */
export function projectsRootForHost(
  host: string,
  folders: Record<string, FolderEntry[]>,
  globalDefault?: string
): string | undefined {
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
export function repairPathUnderProjectsRoot(
  remotePath: string,
  projectsRoot: string
): string {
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
export function hostSourceAlias(
  data: FoldersFile | undefined,
  jsonKey: string
): string {
  const settings = data?.hostFolderSettings;
  if (!settings) {
    return jsonKey;
  }
  const settingsKey =
    Object.keys(settings).find((key) => key === jsonKey) ??
    Object.keys(settings).find((key) => sameHost(key, jsonKey));
  const source = settingsKey ? settings[settingsKey]?.Source?.trim() : "";
  return source || jsonKey;
}

function foldersLookupKeys(data: FoldersFile): string[] {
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
export function resolveFoldersJsonKey(
  data: FoldersFile | undefined,
  sshOrKey: string
): string | undefined {
  if (!data) {
    return undefined;
  }
  const keys = foldersLookupKeys(data);
  const bySource = keys.find((key) =>
    sameHost(hostSourceAlias(data, key), sshOrKey)
  );
  if (bySource) {
    return bySource;
  }
  return keys.find((key) => sameHost(key, sshOrKey));
}

/** Libellé SSH-Folders : clé JSON si l'hôte a une entrée, sinon l'alias. */
export function hostDisplayLabel(
  data: FoldersFile | undefined,
  sshAlias: string,
  local = false
): string {
  if (local || !data) {
    return sshAlias;
  }
  return resolveFoldersJsonKey(data, sshAlias) ?? sshAlias;
}

/** Infobulle hôte : « libellé (Source) » si les deux noms diffèrent. */
export function hostDisplayTooltip(display: string, source: string): string {
  if (sameHost(display, source)) {
    return display;
  }
  return `${display} (${source})`;
}

export function foldersForHost(
  data: FoldersFile,
  host: string
): FolderEntry[] {
  const entries: FolderEntry[] = [];
  const seen = new Set<string>();
  for (const [key, list] of Object.entries(data.folders)) {
    const source = hostSourceAlias(data, key);
    if (!sameHost(source, host) && !sameHost(key, host)) {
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

export function findFolderEntry(
  data: FoldersFile,
  host: string,
  remotePath: string
): FolderEntry | undefined {
  return foldersForHost(data, host).find((entry) => entry.path === remotePath);
}

/** Noms de VirtualHost distincts (casse conservée de la première occurrence). */
export function localVirtualHosts(data: FoldersFile | undefined): string[] {
  const list = data?.local ?? [];
  const names: string[] = [];
  const seen = new Set<string>();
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

export function localFoldersForHost(
  data: FoldersFile | undefined,
  virtualHost: string
): LocalFolderEntry[] {
  const list = data?.local ?? [];
  const entries: LocalFolderEntry[] = [];
  const seen = new Set<string>();
  for (const entry of list) {
    if (!sameHost(entry.VirtualHost, virtualHost)) {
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

export function findLocalFolderEntry(
  data: FoldersFile | undefined,
  virtualHost: string,
  localPath: string
): LocalFolderEntry | undefined {
  return localFoldersForHost(data, virtualHost).find((entry) =>
    sameLocalPath(entry.path, localPath)
  );
}

function existingHostKey(data: FoldersFile, host: string): string | undefined {
  const resolved = resolveFoldersJsonKey(data, host);
  if (!resolved) {
    return undefined;
  }
  if (Object.prototype.hasOwnProperty.call(data.folders, resolved)) {
    return resolved;
  }
  return Object.keys(data.folders).find((key) => sameHost(key, resolved));
}

function existingVirtualHostName(
  data: FoldersFile,
  virtualHost: string
): string | undefined {
  return data.local?.find((entry) => sameHost(entry.VirtualHost, virtualHost))
    ?.VirtualHost;
}

function isFolderEntry(value: unknown): value is FolderEntry {
  if (!value || typeof value !== "object") {
    return false;
  }
  const entry = value as FolderEntry;
  return typeof entry.path === "string";
}

function normalizeFolderEntryList(raw: unknown): FolderEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter(isFolderEntry)
    .map((entry) => {
      const color = parseIconPaletteColor(
        (entry as FolderEntry & { color?: string }).color
      );
      return {
        path: entry.path,
        ...(entry.label ? { label: entry.label } : {}),
        ...(entry.favorite === true ? { favorite: true } : {}),
        ...(color ? { color } : {}),
      };
    });
}

function parseHostFoldersValue(raw: unknown): {
  items: FolderEntry[];
  settings?: HostFolderSettings;
} {
  if (Array.isArray(raw)) {
    return { items: normalizeFolderEntryList(raw) };
  }
  if (!raw || typeof raw !== "object") {
    return { items: [] };
  }
  const rec = raw as Record<string, unknown>;
  const items = normalizeFolderEntryList(rec.items ?? rec.folders ?? rec.entries);
  const settings: HostFolderSettings = {};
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
export function serializeFoldersForJson(
  data: FoldersFile
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const settings = data.hostFolderSettings ?? {};
  const hosts = new Set([...Object.keys(data.folders), ...Object.keys(settings)]);
  for (const host of hosts) {
    const items = data.folders[host] ?? [];
    const settingsKey =
      Object.keys(settings).find((key) => sameHost(key, host)) ?? host;
    const block = settings[settingsKey];
    const hasDefault =
      block &&
      Object.prototype.hasOwnProperty.call(block, "DefaultHostFolder");
    const source = block?.Source?.trim() || host;
    if (!hasDefault && items.length === 0 && !block?.Source?.trim()) {
      continue;
    }
    const serialized: Record<string, unknown> = { Source: source };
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

function isLocalFolderEntry(value: unknown): value is LocalFolderEntry {
  if (!value || typeof value !== "object") {
    return false;
  }
  const entry = value as LocalFolderEntry;
  return (
    typeof entry.VirtualHost === "string" &&
    entry.VirtualHost.trim().length > 0 &&
    typeof entry.path === "string" &&
    entry.path.trim().length > 0
  );
}

function normalizeDefaults(raw: unknown): FolderDefaults | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const rec = raw as Record<string, unknown>;
  const defaults: FolderDefaults = { ...rec };
  if (typeof rec.DefaultFolder === "string") {
    const trimmed = rec.DefaultFolder.trim();
    // Chaîne vide : clé conservée dans le JSON (documentation), ignorée à l'usage.
    defaults.DefaultFolder = trimmed ? assertRemotePath(trimmed) : "";
  } else {
    delete defaults.DefaultFolder;
  }
  if (typeof rec.DefaultHostFolder === "string") {
    const trimmed = rec.DefaultHostFolder.trim();
    if (trimmed) {
      expandDefaultHostFolderTemplate(trimmed, "user");
      defaults.DefaultHostFolder = trimmed;
    } else {
      defaults.DefaultHostFolder = "";
    }
  } else {
    delete defaults.DefaultHostFolder;
  }
  if (typeof rec.DefaultLocalScanFolder === "string") {
    const trimmed = rec.DefaultLocalScanFolder.trim();
    defaults.DefaultLocalScanFolder = trimmed ? assertLocalPath(trimmed) : "";
  } else {
    delete defaults.DefaultLocalScanFolder;
  }
  if (typeof rec.RecentLimit === "number" && Number.isFinite(rec.RecentLimit)) {
    defaults.RecentLimit = Math.min(
      MAX_RECENT_LIMIT,
      Math.max(1, Math.round(rec.RecentLimit))
    );
  } else {
    delete defaults.RecentLimit;
  }
  if (typeof rec.ActiveColor === "string" && parseActiveColor(rec.ActiveColor)) {
    defaults.ActiveColor = rec.ActiveColor.trim();
  } else {
    delete defaults.ActiveColor;
  }
  if (typeof rec.SortAlphabetical === "boolean") {
    defaults.SortAlphabetical = rec.SortAlphabetical;
  } else {
    delete defaults.SortAlphabetical;
  }
  if (typeof rec.GroupSameName === "boolean") {
    defaults.GroupSameName = rec.GroupSameName;
  } else {
    delete defaults.GroupSameName;
  }
  if (Array.isArray(rec.HiddenHosts)) {
    defaults.HiddenHosts = rec.HiddenHosts.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0
    ).map((item) => item.trim());
  } else {
    delete defaults.HiddenHosts;
  }
  if (Array.isArray(rec.FavoriteHosts)) {
    defaults.FavoriteHosts = rec.FavoriteHosts.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0
    ).map((item) => item.trim());
  } else {
    delete defaults.FavoriteHosts;
  }
  if (Array.isArray(rec.LastFolder)) {
    defaults.LastFolder = rec.LastFolder.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0
    ).map((item) => item.trim());
  } else {
    delete defaults.LastFolder;
  }
  if (Array.isArray(rec.ArchiveParents)) {
    defaults.ArchiveParents = rec.ArchiveParents.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0
    ).map((item) => item.trim());
  } else {
    delete defaults.ArchiveParents;
  }
  if (
    typeof rec.VirtualHostPosition === "string" &&
    (VIRTUAL_HOST_POSITIONS as readonly string[]).includes(
      rec.VirtualHostPosition
    )
  ) {
    defaults.VirtualHostPosition = rec.VirtualHostPosition as VirtualHostPosition;
  } else {
    delete defaults.VirtualHostPosition;
  }
  const hostColors = normalizeHostIconColors(rec.HostIconColors);
  if (hostColors) {
    defaults.HostIconColors = hostColors;
  } else {
    delete defaults.HostIconColors;
  }
  if (Array.isArray(rec.IconColorFilters)) {
    const filters = rec.IconColorFilters.map((item) =>
      normalizeIconColorFilter(item)
    ).filter((item): item is IconColorFilter => item !== undefined);
    if (filters.length > 0) {
      defaults.IconColorFilters = filters;
    } else {
      delete defaults.IconColorFilters;
    }
  } else {
    delete defaults.IconColorFilters;
  }
  if (typeof rec.FavoriteHostIconColor === "string") {
    const trimmed = rec.FavoriteHostIconColor.trim();
    if (!trimmed) {
      defaults.FavoriteHostIconColor = "";
    } else if (parseIconPaletteColor(trimmed)) {
      defaults.FavoriteHostIconColor = trimmed;
    } else {
      delete defaults.FavoriteHostIconColor;
    }
  } else {
    delete defaults.FavoriteHostIconColor;
  }
  if (typeof rec.RepeatFavoriteHostsInList === "boolean") {
    defaults.RepeatFavoriteHostsInList = rec.RepeatFavoriteHostsInList;
  } else {
    delete defaults.RepeatFavoriteHostsInList;
  }
  if (Array.isArray(rec.HostScripts)) {
    defaults.HostScripts = rec.HostScripts.map((item) =>
      normalizeHostScriptEntry(item)
    ).filter((item): item is HostScriptEntry => item !== undefined);
  } else {
    delete defaults.HostScripts;
  }
  if (typeof rec.ConnectWarmup === "boolean") {
    defaults.ConnectWarmup = rec.ConnectWarmup;
  } else {
    delete defaults.ConnectWarmup;
  }
  if (typeof rec.ConnectWarmupAttempts === "number") {
    defaults.ConnectWarmupAttempts = rec.ConnectWarmupAttempts;
  } else {
    delete defaults.ConnectWarmupAttempts;
  }
  if (typeof rec.ConnectWarmupDelayMs === "number") {
    defaults.ConnectWarmupDelayMs = rec.ConnectWarmupDelayMs;
  } else {
    delete defaults.ConnectWarmupDelayMs;
  }
  const hostConnectWarmup = normalizeHostConnectWarmup(rec.HostConnectWarmup);
  if (hostConnectWarmup) {
    defaults.HostConnectWarmup = hostConnectWarmup;
  } else {
    delete defaults.HostConnectWarmup;
  }
  return Object.keys(defaults).length > 0 ? defaults : undefined;
}

function normalizeHex(value: string): string | undefined {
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

export function parseActiveColor(raw: unknown): ActiveColor | undefined {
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

function iconColorFilterHasMatcher(filter: IconColorFilter): boolean {
  return (
    filter.name !== undefined ||
    filter.label !== undefined ||
    filter.path !== undefined ||
    filter.favorite === true ||
    filter.archive === true
  );
}

/** Ancien raccourci : `path` sans `/` ni joker → `label` (entrée dossier). */
export function migrateLegacyIconColorFilters(
  filters: unknown
): { filters: unknown; changed: boolean } {
  if (!Array.isArray(filters)) {
    return { filters, changed: false };
  }
  let changed = false;
  const next = filters.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return item;
    }
    const rec = item as Record<string, unknown>;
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

export const ICON_COLOR_FILTERS_BAK_SUFFIX = ".icon-color-filters.bak";
export const HOST_SOURCE_BAK_SUFFIX = ".source.bak";

function isIconColorFilterScope(value: unknown): value is IconColorFilterScope {
  return value === "host" || value === "folder";
}

export function normalizeIconColorFilter(
  raw: unknown
): IconColorFilter | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const rec = raw as Record<string, unknown>;
  if (!isIconColorFilterScope(rec.scope)) {
    return undefined;
  }
  const color = parseIconPaletteColor(rec.color);
  if (!color) {
    return undefined;
  }
  const filter: IconColorFilter = { scope: rec.scope, color };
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
  if (
    filter.scope === "host" &&
    (filter.archive === true || filter.path || filter.label)
  ) {
    return undefined;
  }
  return filter;
}

export function normalizeHostConnectWarmup(
  raw: unknown
): Record<string, boolean> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const out: Record<string, boolean> = {};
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
export function hostConnectWarmupOverride(
  data: FoldersFile | undefined,
  alias: string
): boolean | undefined {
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
export function connectWarmupEnabled(
  data: FoldersFile | undefined,
  alias: string
): boolean {
  const override = hostConnectWarmupOverride(data, alias);
  if (override !== undefined) {
    return override;
  }
  if (data?.defaults?.ConnectWarmup === true) {
    return true;
  }
  return DEFAULT_SETTINGS.ConnectWarmup;
}

export function connectWarmupOptions(
  data: FoldersFile | undefined
): { attempts: number; delayMs: number } {
  const attemptsRaw = data?.defaults?.ConnectWarmupAttempts;
  let attempts: number = DEFAULT_SETTINGS.ConnectWarmupAttempts;
  if (
    typeof attemptsRaw === "number" &&
    Number.isFinite(attemptsRaw) &&
    attemptsRaw >= 1
  ) {
    attempts = Math.min(
      MAX_CONNECT_WARMUP_ATTEMPTS,
      Math.floor(attemptsRaw)
    );
  }
  const delayRaw = data?.defaults?.ConnectWarmupDelayMs;
  let delayMs: number = DEFAULT_SETTINGS.ConnectWarmupDelayMs;
  if (
    typeof delayRaw === "number" &&
    Number.isFinite(delayRaw) &&
    delayRaw >= 0
  ) {
    delayMs = Math.min(MAX_CONNECT_WARMUP_DELAY_MS, Math.floor(delayRaw));
  }
  return { attempts, delayMs };
}

/** `false` = connexion sans dossier pour cet hôte ; chaîne = modèle ; `undefined` = pas d'entrée. */
export function hostDefaultFolderOverride(
  data: FoldersFile | undefined,
  alias: string
): string | false | undefined {
  const map = data?.hostFolderSettings;
  if (!map || typeof map !== "object") {
    return undefined;
  }
  const resolved = resolveFoldersJsonKey(data, alias);
  const key =
    (resolved &&
      (Object.keys(map).find((entry) => entry === resolved) ??
        Object.keys(map).find((entry) => sameHost(entry, resolved)))) ||
    Object.keys(map).find((entry) => sameHost(entry, alias));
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

export function normalizeHostIconColors(
  raw: unknown
): Record<string, IconPaletteName> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const out: Record<string, IconPaletteName> = {};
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

export function parseIconPaletteColor(raw: unknown): IconPaletteName | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }
  const text = raw.trim().toLowerCase();
  const alias = ICON_PALETTE_ALIASES[text];
  if (alias) {
    return alias;
  }
  if ((ICON_PALETTE_NAMES as readonly string[]).includes(text)) {
    return text as IconPaletteName;
  }
  return undefined;
}

/** Vert si la clé est absente ou illisible. */
export function activeColorOf(data: FoldersFile | undefined): ActiveColor {
  return (
    parseActiveColor(data?.defaults?.ActiveColor) ?? {
      kind: "name",
      name: "green",
    }
  );
}

/** Couleur palette des hôtes favoris (FavoriteHosts). Absent ou vide = pas de teinte dédiée. */
export function repeatFavoriteHostsInList(
  data: FoldersFile | undefined
): boolean {
  return data?.defaults?.RepeatFavoriteHostsInList === true;
}

export function favoriteHostIconColorOf(
  data: FoldersFile | undefined
): IconPaletteName | undefined {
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

function rawDefaultsRecord(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  return raw as Record<string, unknown>;
}

/** Ajoute les clés du catalogue absentes du fichier. Une clé déjà présente est conservée. */
export function applyMissingDefaults(
  data: FoldersFile,
  rawDefaults: unknown,
  options?: { seedDefaultLocal?: boolean }
): { data: FoldersFile; added: boolean } {
  const raw = rawDefaultsRecord(rawDefaults);
  const defaults: FolderDefaults = { ...(data.defaults ?? {}) };
  let added = false;
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) {
      continue;
    }
    defaults[key] =
      key === "HostScripts" && Array.isArray(value)
        ? (value as HostScriptEntry[]).map((item) => ({ ...item }))
        : Array.isArray(value)
          ? [...value]
          : typeof value === "object" && value !== null
            ? { ...(value as Record<string, unknown>) }
            : value;
    added = true;
  }
  // `local` toujours présent à l'écriture. Seed Documents seulement si la clé
  // manquait entièrement dans le fichier d'origine (pas si `local: []`).
  let local = data.local;
  if (!Array.isArray(local)) {
    local =
      options?.seedDefaultLocal === true
        ? DEFAULT_LOCAL_SEED.map((entry) => ({ ...entry }))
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

function normalizeFile(raw: unknown): FoldersFile {
  return normalizeFileWithMeta(raw).data;
}

export function normalizeFileWithMeta(raw: unknown): {
  data: FoldersFile;
  repairedPaths: boolean;
  migratedIconColorFilters: boolean;
  migratedHostSource: boolean;
} {
  if (!raw || typeof raw !== "object") {
    return {
      data: { ...EMPTY_FILE },
      repairedPaths: false,
      migratedIconColorFilters: false,
      migratedHostSource: false,
    };
  }
  let source = raw as FoldersFile;
  let migratedIconColorFilters = false;
  const rawDefaultsForMigrate = source.defaults as Record<string, unknown> | undefined;
  if (rawDefaultsForMigrate && Array.isArray(rawDefaultsForMigrate.IconColorFilters)) {
    const { filters, changed } = migrateLegacyIconColorFilters(
      rawDefaultsForMigrate.IconColorFilters
    );
    if (changed) {
      migratedIconColorFilters = true;
      source = {
        ...source,
        defaults: {
          ...(source.defaults ?? {}),
          IconColorFilters: filters as IconColorFilter[],
        },
      };
    }
  }
  const foldersRaw = source.folders;
  // `folders` absent ou invalide : on garde quand même `local[]` (VirtualHost).
  const folders: Record<string, FolderEntry[]> = {};
  const hostFolderSettings: Record<string, HostFolderSettings> = {};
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
  const rawDefaults = source.defaults as Record<string, unknown> | undefined;
  const legacyHostFolders = rawDefaults?.HostDefaultFolders;
  if (legacyHostFolders && typeof legacyHostFolders === "object") {
    for (const [host, value] of Object.entries(
      legacyHostFolders as Record<string, unknown>
    )) {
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
  const local: LocalFolderEntry[] = [];
  if (Array.isArray(localRaw)) {
    for (const item of localRaw) {
      if (!isLocalFolderEntry(item)) {
        continue;
      }
      try {
        const color = parseIconPaletteColor(
          (item as LocalFolderEntry & { color?: string }).color
        );
        local.push({
          VirtualHost: item.VirtualHost.trim(),
          path: assertLocalPath(item.path),
          ...(item.label?.trim() ? { label: item.label.trim() } : {}),
          ...(item.favorite === true ? { favorite: true } : {}),
          ...(color ? { color } : {}),
        });
      } catch {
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
    const settingsKey =
      Object.keys(hostFolderSettings).find((entry) => entry === key) ?? key;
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

async function backupFoldersFileBeforeMigration(
  filePath: string,
  content: string,
  suffix: string
): Promise<void> {
  await fs.writeFile(`${filePath}${suffix}`, content, "utf8");
}

let foldersCache: { path: string; data: FoldersFile } | undefined;
let foldersInFlight: Promise<FoldersFile> | undefined;

export function invalidateFoldersCache(): void {
  foldersCache = undefined;
}

export function cachedFoldersFile(): FoldersFile | undefined {
  const filePath = getFoldersConfigPath();
  if (foldersCache && foldersCache.path === filePath) {
    return foldersCache.data;
  }
  return undefined;
}

async function loadFoldersFile(filePath: string): Promise<FoldersFile> {
  let content: string;
  try {
    content = await fs.readFile(filePath, "utf8");
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      const data = { ...EMPTY_FILE };
      foldersCache = { path: filePath, data };
      return data;
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(
      vscode.l10n.t("Invalid JSON file: {0}", filePath)
    );
  }

  const { data, repairedPaths, migratedIconColorFilters, migratedHostSource } =
    normalizeFileWithMeta(parsed);
  const rawDefaults =
    parsed && typeof parsed === "object"
      ? (parsed as FoldersFile).defaults
      : undefined;
  const rawHadLocal =
    parsed !== null &&
    typeof parsed === "object" &&
    Object.prototype.hasOwnProperty.call(parsed, "local");
  const merged = applyMissingDefaults(data, rawDefaults, {
    seedDefaultLocal: !rawHadLocal,
  });
  foldersCache = { path: filePath, data: merged.data };
  const persistRepair =
    repairedPaths && !isDevMode();
  const persistIconFilterMigration =
    migratedIconColorFilters && !isDevMode();
  const persistHostSourceMigration = migratedHostSource && !isDevMode();
  if (
    merged.added ||
    persistRepair ||
    persistIconFilterMigration ||
    persistHostSourceMigration
  ) {
    if (persistIconFilterMigration) {
      await backupFoldersFileBeforeMigration(
        filePath,
        content,
        ICON_COLOR_FILTERS_BAK_SUFFIX
      );
    }
    if (persistHostSourceMigration) {
      try {
        await fs.access(`${filePath}${HOST_SOURCE_BAK_SUFFIX}`);
      } catch {
        await backupFoldersFileBeforeMigration(
          filePath,
          content,
          HOST_SOURCE_BAK_SUFFIX
        );
      }
    }
    await writeFoldersFile(merged.data);
  }
  return foldersCache.data;
}

export async function readFoldersFile(): Promise<FoldersFile> {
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
  "DefaultLocalScanFolder",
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
] as const;

function compareJsonName(a: string, b: string): number {
  return a.localeCompare(b, "fr", { sensitivity: "base", numeric: true });
}

function folderSortLabel(entry: { label?: string; path: string }): string {
  const label = entry.label?.trim();
  if (label) {
    return label;
  }
  const normalized = entry.path.replace(/\\/g, "/").replace(/\/+$/, "");
  const parts = normalized.split("/");
  return parts[parts.length - 1] || entry.path;
}

/** Réordonne `defaults` par catégorie. `HostIconColors`, `IconColorFilters`, `HostScripts` et `HostConnectWarmup` gardent leur ordre d'exécution. */
export function orderDefaultsForJson(
  defaults: FolderDefaults | undefined
): FolderDefaults {
  const source = defaults ?? {};
  const ordered: FolderDefaults = {};
  for (const key of DEFAULTS_KEY_ORDER) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      (ordered as Record<string, unknown>)[key] = source[key];
    }
  }
  for (const [key, value] of Object.entries(source)) {
    if (!Object.prototype.hasOwnProperty.call(ordered, key)) {
      (ordered as Record<string, unknown>)[key] = value;
    }
  }
  return ordered;
}

/** Hôtes A-Z, dossiers A-Z, `local[]` par VirtualHost puis libellé. */
export function tidyFoldersData(data: FoldersFile): FoldersFile {
  const hostNames = [
    ...new Set([
      ...Object.keys(data.folders),
      ...Object.keys(data.hostFolderSettings ?? {}),
    ]),
  ].sort(compareJsonName);
  const folders: Record<string, FolderEntry[]> = {};
  const hostFolderSettings: Record<string, HostFolderSettings> = {};
  for (const host of hostNames) {
    const list = [...(data.folders[host] ?? [])].sort((a, b) =>
      compareJsonName(folderSortLabel(a), folderSortLabel(b))
    );
    if (list.length > 0 || data.folders[host]) {
      folders[host] = list;
    }
    const settingsKey =
      Object.keys(data.hostFolderSettings ?? {}).find((key) => key === host) ??
      Object.keys(data.hostFolderSettings ?? {}).find((key) =>
        sameHost(key, host)
      );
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

export async function tidyFoldersFile(): Promise<void> {
  const data = await readFoldersFile();
  await writeFoldersFile(tidyFoldersData(data));
}

export async function writeFoldersFile(data: FoldersFile): Promise<void> {
  const filePath = getFoldersConfigPath();
  assertDevWritePath(filePath);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await copySchemaNextToConfig(filePath);
  const complete = applyMissingDefaults(data, data.defaults).data;
  const local = complete.local ?? [];
  const payload = `${JSON.stringify(
    {
      $schema: RELATIVE_SCHEMA,
      defaults: complete.defaults ?? { ...DEFAULT_SETTINGS },
      local,
      folders: serializeFoldersForJson(complete),
    },
    null,
    2
  )}\n`;
  await fs.writeFile(filePath, payload, "utf8");
  // `complete.folders` est déjà normalisé (tableaux). Reparser perdrait `Source`
  // et `DefaultHostFolder`, stockés à part dans `hostFolderSettings`.
  foldersCache = { path: filePath, data: complete };
}

export function defaultFolderPath(data: FoldersFile): string | undefined {
  const value = data.defaults?.DefaultFolder?.trim();
  return value || undefined;
}

/** Point de départ du navigateur local pour l'action « Scanner un dossier ». */
export function defaultLocalScanFolderPath(
  data: FoldersFile | undefined
): string {
  const value = data?.defaults?.DefaultLocalScanFolder?.trim();
  if (value) {
    return value;
  }
  return DEFAULT_SETTINGS.DefaultLocalScanFolder;
}

/** Modèle d'ouverture au clic hôte : `folders.<alias>.DefaultHostFolder` prime sur le global. */
export function defaultHostFolderTemplate(
  data: FoldersFile | undefined,
  alias?: string
): string | undefined {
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
export function expandDefaultHostFolderTemplate(
  template: string,
  sshUser: string
): string {
  const user = sshUser.trim() || os.userInfo().username;
  const expanded = template.replace(/USERNAME/g, user);
  return assertRemotePath(expanded);
}

export function resolveDefaultHostFolder(
  data: FoldersFile | undefined,
  alias: string,
  sshUser: string
): string | undefined {
  const template = defaultHostFolderTemplate(data, alias);
  if (!template) {
    return undefined;
  }
  return expandDefaultHostFolderTemplate(template, sshUser);
}

/** Vrai par défaut. `false` conserve l'ordre du fichier SSH config et du JSON. */
export function sortAlphabetical(data: FoldersFile | undefined): boolean {
  return data?.defaults?.SortAlphabetical !== false;
}

/** Vrai par défaut. `false` laisse chaque dossier séparé dans la vue A-Z. */
export function groupSameName(data: FoldersFile | undefined): boolean {
  return data?.defaults?.GroupSameName !== false;
}

/** Position des VirtualHost dans la vue par hôte (défaut : alphabet = mélangés). */
export function virtualHostPosition(
  data: FoldersFile | undefined
): VirtualHostPosition {
  const value = data?.defaults?.VirtualHostPosition;
  if (value === "top" || value === "bottom" || value === "alphabet") {
    return value;
  }
  return DEFAULT_SETTINGS.VirtualHostPosition;
}

/**
 * Compare deux racines hôte pour la vue par hôte.
 * Favoris d'abord, puis VirtualHostPosition, puis tri alphabétique si activé.
 */
export type CompareHostRootsOptions = {
  /** Ne pas remonter les favoris (liste principale quand RepeatFavoriteHostsInList). */
  ignoreFavoritePin?: boolean;
};

export function compareHostRoots(
  a: { alias: string; local: boolean; favorite: boolean; displayLabel?: string },
  b: { alias: string; local: boolean; favorite: boolean; displayLabel?: string },
  data: FoldersFile | undefined,
  options: CompareHostRootsOptions = {}
): number {
  if (
    !options.ignoreFavoritePin &&
    a.favorite !== b.favorite
  ) {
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
    const byName = (a.displayLabel ?? a.alias).localeCompare(
      b.displayLabel ?? b.alias,
      "fr",
      {
        sensitivity: "base",
        numeric: true,
      }
    );
    if (byName !== 0) {
      return byName;
    }
  } else if (position === "alphabet" && a.local !== b.local) {
    return Number(a.local) - Number(b.local);
  }
  return Number(a.local) - Number(b.local);
}

export function hiddenHostPatterns(data: FoldersFile | undefined): string[] {
  const list = data?.defaults?.HiddenHosts;
  return Array.isArray(list) ? list : [];
}

/** Libellés placés en fin de liste (ordre du tableau). Par défaut Projects puis _old. */
export function lastFolderNames(data: FoldersFile | undefined): string[] {
  const list = data?.defaults?.LastFolder;
  return Array.isArray(list) ? list : [...DEFAULT_SETTINGS.LastFolder];
}

/** Indice dans LastFolder, ou -1 si le libellé n'y figure pas (comparaison sans casse). */
export function lastFolderRank(
  label: string,
  data: FoldersFile | undefined
): number {
  const needle = label.trim();
  if (!needle) {
    return -1;
  }
  return lastFolderNames(data).findIndex(
    (name) => name.localeCompare(needle, "fr", { sensitivity: "base" }) === 0
  );
}

export function isLastFolderLabel(
  label: string,
  data: FoldersFile | undefined
): boolean {
  return lastFolderRank(label, data) >= 0;
}

/** Noms de dossier parent considérés comme archive. Par défaut `_old` et `old`. */
export function archiveParentNames(data: FoldersFile | undefined): string[] {
  const list = data?.defaults?.ArchiveParents;
  return Array.isArray(list) ? list : [...DEFAULT_SETTINGS.ArchiveParents];
}

/** Nom du dossier parent immédiat (POSIX, `~` conservé). */
export function pathParentName(folderPath: string): string {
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
export function isArchiveFolderPath(
  folderPath: string,
  data: FoldersFile | undefined
): boolean {
  const parent = pathParentName(folderPath);
  if (!parent) {
    return false;
  }
  return archiveParentNames(data).some(
    (name) => name.localeCompare(parent, "fr", { sensitivity: "base" }) === 0
  );
}

const HOST_SCRIPT_WHEN = ["connect", "disconnect"] as const;

function normalizeHostScriptEntry(raw: unknown): HostScriptEntry | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const rec = raw as Record<string, unknown>;
  if (typeof rec.host !== "string" || typeof rec.command !== "string") {
    return undefined;
  }
  const host = rec.host.trim();
  const command = rec.command.trim();
  if (!host || !command) {
    return undefined;
  }
  if (
    typeof rec.when !== "string" ||
    !(HOST_SCRIPT_WHEN as readonly string[]).includes(rec.when)
  ) {
    return undefined;
  }
  return { host, when: rec.when as HostScriptWhen, command };
}

export function hostScriptEntries(
  data: FoldersFile | undefined
): HostScriptEntry[] {
  const list = data?.defaults?.HostScripts;
  if (Array.isArray(list)) {
    return list;
  }
  return DEFAULT_SETTINGS.HostScripts.map((item) => ({ ...item }));
}

/** Entrées dont le motif `host` correspond à l'alias et au moment demandé. */
export function hostScriptsForEvent(
  alias: string,
  when: HostScriptWhen,
  data: FoldersFile | undefined
): HostScriptEntry[] {
  return hostScriptEntries(data).filter(
    (entry) => entry.when === when && hostPatternMatches(entry.host, alias)
  );
}

export function hostPatternMatches(pattern: string, alias: string): boolean {
  const trimmed = pattern.trim();
  if (!trimmed) {
    return false;
  }
  if (!/[*?]/.test(trimmed)) {
    return sameHost(trimmed, alias);
  }
  const escaped = trimmed
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`, "i").test(alias);
}

/** Vrai si l'alias correspond à un motif de `defaults.HiddenHosts`. */
export function isHostHidden(
  alias: string,
  data: FoldersFile | undefined
): boolean {
  return hiddenHostPatterns(data).some((pattern) =>
    hostPatternMatches(pattern, alias)
  );
}

export function favoriteHostNames(data: FoldersFile | undefined): string[] {
  const list = data?.defaults?.FavoriteHosts;
  return Array.isArray(list) ? list : [...DEFAULT_SETTINGS.FavoriteHosts];
}

/** Vrai si l'alias figure dans `defaults.FavoriteHosts` (sans casse). */
export function isFavoriteHost(
  alias: string,
  data: FoldersFile | undefined
): boolean {
  return favoriteHostNames(data).some((name) => sameHost(name, alias));
}

export function isFavoriteFolder(
  entry: FolderEntry | LocalFolderEntry | undefined
): boolean {
  return entry?.favorite === true;
}

export function visibleHostAliases(
  aliases: readonly string[],
  data: FoldersFile | undefined
): string[] {
  return aliases.filter((alias) => !isHostHidden(alias, data));
}

export function recentLimit(data: FoldersFile): number {
  const value = data.defaults?.RecentLimit;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_RECENT_LIMIT;
  }
  return Math.min(MAX_RECENT_LIMIT, Math.max(1, Math.round(value)));
}

export function labelFromDefaultFolder(
  remotePath: string,
  defaultFolder?: string
): string {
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
export async function addFolderEntries(
  host: string,
  entries: FolderEntry[]
): Promise<number> {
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
export async function addLocalFolderEntries(
  virtualHost: string,
  entries: LocalFolderEntry[]
): Promise<number> {
  const data = await readFoldersFile();
  const group =
    existingVirtualHostName(data, virtualHost) ?? virtualHost.trim();
  const list = data.local ?? [];
  let added = 0;
  for (const entry of entries) {
    const pathValue = assertLocalPath(entry.path);
    if (
      list.some(
        (item) =>
          sameHost(item.VirtualHost, group) &&
          sameLocalPath(item.path, pathValue)
      )
    ) {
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

export async function addFolderEntry(
  host: string,
  entry: FolderEntry
): Promise<void> {
  const data = await readFoldersFile();
  const key = existingHostKey(data, host) ?? host;
  if (foldersForHost(data, key).some((item) => item.path === entry.path)) {
    throw new Error(
      vscode.l10n.t("This folder is already registered for this host.")
    );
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

export async function addLocalFolderEntry(
  entry: LocalFolderEntry
): Promise<void> {
  const data = await readFoldersFile();
  const virtualHost =
    existingVirtualHostName(data, entry.VirtualHost) ?? entry.VirtualHost.trim();
  const pathValue = assertLocalPath(entry.path);
  if (
    localFoldersForHost(data, virtualHost).some((item) =>
      sameLocalPath(item.path, pathValue)
    )
  ) {
    throw new Error(
      vscode.l10n.t("This local folder is already registered for this group.")
    );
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

export async function renameFolderEntry(
  host: string,
  remotePath: string,
  label: string
): Promise<void> {
  const data = await readFoldersFile();
  const key = existingHostKey(data, host);
  const list = key ? data.folders[key] ?? [] : [];
  const entry = list.find((item) => item.path === remotePath);
  if (!key || !entry) {
    throw new Error(
      vscode.l10n.t("Folder not found in configuration.")
    );
  }
  const trimmed = label.trim();
  if (trimmed) {
    entry.label = trimmed;
  } else {
    delete entry.label;
  }
  await writeFoldersFile(data);
}

export async function renameLocalFolderEntry(
  virtualHost: string,
  localPath: string,
  label: string
): Promise<void> {
  const data = await readFoldersFile();
  const entry = data.local?.find(
    (item) =>
      sameHost(item.VirtualHost, virtualHost) &&
      sameLocalPath(item.path, localPath)
  );
  if (!entry) {
    throw new Error(
      vscode.l10n.t("Local folder not found in configuration.")
    );
  }
  const trimmed = label.trim();
  if (trimmed) {
    entry.label = trimmed;
  } else {
    delete entry.label;
  }
  await writeFoldersFile(data);
}

export async function removeFolderEntry(
  host: string,
  remotePath: string
): Promise<void> {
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

export async function removeLocalFolderEntry(
  virtualHost: string,
  localPath: string
): Promise<void> {
  const data = await readFoldersFile();
  if (!data.local) {
    return;
  }
  data.local = data.local.filter(
    (item) =>
      !(
        sameHost(item.VirtualHost, virtualHost) &&
        sameLocalPath(item.path, localPath)
      )
  );
  // Conserve `local: []` pour ne pas re-semer Documents au prochain chargement.
  await writeFoldersFile(data);
}

/** Bascule `favorite` sur un dossier distant. Retourne le nouvel état. */
export async function toggleFolderFavorite(
  host: string,
  remotePath: string
): Promise<boolean> {
  const data = await readFoldersFile();
  const key = existingHostKey(data, host);
  const entry = key
    ? (data.folders[key] ?? []).find((item) => item.path === remotePath)
    : undefined;
  if (!key || !entry) {
    throw new Error(
      vscode.l10n.t("Folder not found in configuration.")
    );
  }
  const next = entry.favorite !== true;
  if (next) {
    entry.favorite = true;
  } else {
    delete entry.favorite;
  }
  await writeFoldersFile(data);
  return next;
}

/** Bascule `favorite` sur un dossier local. Retourne le nouvel état. */
export async function toggleLocalFolderFavorite(
  virtualHost: string,
  localPath: string
): Promise<boolean> {
  const data = await readFoldersFile();
  const entry = data.local?.find(
    (item) =>
      sameHost(item.VirtualHost, virtualHost) &&
      sameLocalPath(item.path, localPath)
  );
  if (!entry) {
    throw new Error(
      vscode.l10n.t("Local folder not found in configuration.")
    );
  }
  const next = entry.favorite !== true;
  if (next) {
    entry.favorite = true;
  } else {
    delete entry.favorite;
  }
  await writeFoldersFile(data);
  return next;
}

/** Bascule un alias dans `defaults.FavoriteHosts`. Retourne le nouvel état. */
export async function toggleHostFavorite(alias: string): Promise<boolean> {
  const data = await readFoldersFile();
  const defaults: FolderDefaults = { ...(data.defaults ?? {}) };
  const current = Array.isArray(defaults.FavoriteHosts)
    ? [...defaults.FavoriteHosts]
    : [];
  const index = current.findIndex((name) => sameHost(name, alias));
  let next: boolean;
  if (index >= 0) {
    current.splice(index, 1);
    next = false;
  } else {
    current.push(alias);
    next = true;
  }
  defaults.FavoriteHosts = current;
  data.defaults = defaults;
  await writeFoldersFile(data);
  return next;
}

async function seedFoldersFileFromExample(filePath: string): Promise<void> {
  assertDevWritePath(filePath);
  const raw = await fs.readFile(bundledExamplePath(), "utf8");
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  // L'exemple du dépôt pointe vers ../schemas/ pour l'éditeur.
  // Le fichier installé a le schéma copié dans le même dossier.
  parsed.$schema = RELATIVE_SCHEMA;
  const payload = `${JSON.stringify(parsed, null, 2)}\n`;
  await fs.writeFile(filePath, payload, { encoding: "utf8", flag: "wx" });
}

export async function ensureFoldersFile(): Promise<string> {
  if (isDevMode()) {
    return getFoldersConfigPath();
  }
  const filePath = getFoldersConfigPath();
  let jsonExists = true;
  try {
    await fs.access(filePath);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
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
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code === "EEXIST") {
        // Un autre lancement a créé le fichier : on garde cette copie.
      } else if (err.code === "ENOENT") {
        await writeFoldersFile({ ...EMPTY_FILE });
        return filePath;
      } else {
        throw error;
      }
    }
  }

  await copySchemaIfAbsent(filePath);
  return filePath;
}
