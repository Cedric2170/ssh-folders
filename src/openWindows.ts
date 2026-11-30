import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import {
  hostFromRemoteAuthority,
  sameHost,
  sameRemotePath,
} from "./sshConfig";

type OpenSession = {
  host: string;
  path?: string;
};

let sessions: OpenSession[] = [];
let watchTimer: ReturnType<typeof setTimeout> | undefined;

export function isHostInOpenWindow(alias: string): boolean {
  return sessions.some((item) => sameHost(item.host, alias));
}

export function isFolderInOpenWindow(alias: string, folderPath: string): boolean {
  return sessions.some(
    (item) =>
      item.path !== undefined &&
      sameHost(item.host, alias) &&
      sameRemotePath(item.path, folderPath)
  );
}

/**
 * Chemin distant ouvert pour cet alias (fenêtre suivie), du plus récent au plus ancien.
 * Sans chemin de dossier (hôte seul), retourne undefined.
 */
export function openRemotePathForHost(alias: string): string | undefined {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const item = sessions[i];
    if (item.path !== undefined && sameHost(item.host, alias)) {
      return item.path;
    }
  }
  return undefined;
}

function storageFile(context: vscode.ExtensionContext): string {
  return path.join(context.globalStorageUri.fsPath, "..", "storage.json");
}

function sessionFromUri(value: string): OpenSession | undefined {
  let uri: vscode.Uri;
  try {
    uri = vscode.Uri.parse(value);
  } catch {
    return undefined;
  }
  if (uri.scheme !== "vscode-remote") {
    return undefined;
  }
  const host = hostFromRemoteAuthority(uri.authority);
  if (!host) {
    return undefined;
  }
  if (!uri.path || uri.path === "/") {
    return { host };
  }
  return { host, path: uri.path };
}

function parseSessions(data: unknown): OpenSession[] {
  if (!data || typeof data !== "object") {
    return [];
  }
  const state = (
    data as {
      windowsState?: { openedWindows?: unknown[]; lastActiveWindow?: unknown };
    }
  ).windowsState;
  const windows = [...(state?.openedWindows ?? [])];
  if (state?.lastActiveWindow) {
    windows.push(state.lastActiveWindow);
  }
  const found: OpenSession[] = [];
  const seen = new Set<string>();
  for (const win of windows) {
    if (!win || typeof win !== "object") {
      continue;
    }
    const rec = win as { folder?: unknown; remoteAuthority?: unknown };
    const candidates: OpenSession[] = [];
    if (typeof rec.folder === "string") {
      const session = sessionFromUri(rec.folder);
      if (session) {
        candidates.push(session);
      }
    }
    if (typeof rec.remoteAuthority === "string") {
      const host = hostFromRemoteAuthority(rec.remoteAuthority);
      if (host) {
        candidates.push({ host });
      }
    }
    for (const session of candidates) {
      const key = `${session.host.toLowerCase()}\0${session.path ?? ""}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      found.push(session);
    }
  }
  return found;
}

function readSessions(filePath: string): OpenSession[] | undefined {
  let raw: string;
  try {
    raw = fs.readFileSync(filePath, "utf8");
  } catch {
    return [];
  }
  try {
    return parseSessions(JSON.parse(raw) as unknown);
  } catch {
    return undefined;
  }
}

function sessionHosts(items: OpenSession[]): string[] {
  const hosts: string[] = [];
  for (const item of items) {
    if (!hosts.some((host) => sameHost(host, item.host))) {
      hosts.push(item.host);
    }
  }
  return hosts;
}

function sameSessions(a: OpenSession[], b: OpenSession[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const keys = (items: OpenSession[]): string[] =>
    items
      .map((item) => `${item.host.toLowerCase()}\0${item.path ?? ""}`)
      .sort();
  const left = keys(a);
  const right = keys(b);
  return left.every((key, index) => key === right[index]);
}

/** Suit les fenêtres distantes déjà ouvertes, pour les colorier depuis la fenêtre locale. */
export function watchOpenWindows(
  context: vscode.ExtensionContext,
  onChange: () => void,
  onHostsChanged?: (
    connected: readonly string[],
    disconnected: readonly string[]
  ) => void
): vscode.Disposable {
  const filePath = storageFile(context);
  let primed = false;
  const reload = (): void => {
    const next = readSessions(filePath);
    if (!next) {
      return;
    }
    if (!primed) {
      primed = true;
      sessions = next;
      onChange();
      return;
    }
    if (sameSessions(sessions, next)) {
      return;
    }
    const prevHosts = sessionHosts(sessions);
    const nextHosts = sessionHosts(next);
    sessions = next;
    const connected = nextHosts.filter(
      (host) => !prevHosts.some((prev) => sameHost(prev, host))
    );
    const disconnected = prevHosts.filter(
      (host) => !nextHosts.some((nextHost) => sameHost(nextHost, host))
    );
    if (onHostsChanged && (connected.length > 0 || disconnected.length > 0)) {
      onHostsChanged(connected, disconnected);
    }
    onChange();
  };
  reload();
  let watcher: fs.FSWatcher | undefined;
  try {
    watcher = fs.watch(path.dirname(filePath), (_event, filename) => {
      if (filename !== "storage.json") {
        return;
      }
      if (watchTimer) {
        clearTimeout(watchTimer);
      }
      watchTimer = setTimeout(reload, 200);
    });
  } catch {
    watcher = undefined;
  }
  const timer = setInterval(reload, 3000);
  return new vscode.Disposable(() => {
    watcher?.close();
    clearInterval(timer);
    if (watchTimer) {
      clearTimeout(watchTimer);
    }
  });
}
