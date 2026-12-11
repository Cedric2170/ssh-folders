import * as path from "path";
import {
  expandLocalPath,
  toTildePath,
} from "./foldersConfig";

/** Sous-dossiers immédiats à proposer : noms cachés exclus, archives incluses telles quelles. */
export function scanChildNames(names: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const name = raw.trim();
    if (!name || name === "." || name === ".." || name.startsWith(".")) {
      continue;
    }
    if (name.includes("/") || name.includes("\\")) {
      continue;
    }
    const key = name.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(name);
  }
  return out.sort((a, b) =>
    a.localeCompare(b, "fr", { sensitivity: "base", numeric: true })
  );
}

export function remoteChildPath(parent: string, name: string): string {
  const root = parent.replace(/\/+$/, "") || "";
  return `${root}/${name}`;
}

export function localChildPath(parent: string, name: string): string {
  const joined = path.join(expandLocalPath(parent), name);
  if (parent.trim() === "~" || parent.trim().startsWith("~/")) {
    return toTildePath(joined);
  }
  return joined;
}

export function sameScanPath(a: string, b: string, local: boolean): boolean {
  if (local) {
    return expandLocalPath(a) === expandLocalPath(b);
  }
  const norm = (value: string) => value.replace(/\/+$/, "") || "/";
  return norm(a) === norm(b);
}

/** Noms extraits de la sortie `find … -type d`. */
export function namesFromFindOutput(parent: string, stdout: string): string[] {
  const root = parent.replace(/\/+$/, "");
  const names: string[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    const normalized = trimmed.replace(/\/+$/, "");
    if (normalized === root) {
      continue;
    }
    const prefix = `${root}/`;
    const name = normalized.startsWith(prefix)
      ? normalized.slice(prefix.length)
      : path.posix.basename(normalized);
    if (!name.includes("/")) {
      names.push(name);
    }
  }
  return scanChildNames(names);
}

export function remoteListCommand(remotePath: string, quote: (value: string) => string): string {
  return `find ${quote(remotePath)} -mindepth 1 -maxdepth 1 -type d -print`;
}
