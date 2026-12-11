import { execFile } from "child_process";
import { promisify } from "util";
import * as vscode from "vscode";
import { sshHostNameForHost } from "./sshConfig";

const execFileAsync = promisify(execFile);

/** Une sonde ICMP rapide (quelques secondes max). */
export async function icmpPingTarget(target: string): Promise<boolean> {
  const host = target.trim();
  if (!host) {
    return false;
  }
  const pingArgs =
    process.platform === "win32"
      ? ["-n", "1", "-w", "2000", host]
      : process.platform === "darwin"
        ? ["-c", "1", "-t", "2", host]
        : ["-c", "1", "-W", "2", host];
  try {
    await execFileAsync("ping", pingArgs, { timeout: 4000 });
    return true;
  } catch {
    return false;
  }
}

export async function pingTargetForSshAlias(alias: string): Promise<string> {
  return sshHostNameForHost(alias);
}

/** Ping avant sondes SSH ou warmup ; message d'erreur et false si pas de réponse. */
export async function ensureHostReachableByPing(
  alias: string
): Promise<boolean> {
  const target = await pingTargetForSshAlias(alias);
  if (await icmpPingTarget(target)) {
    return true;
  }
  void vscode.window.showErrorMessage(
    vscode.l10n.t(
      'Host "{0}" is unreachable (no ping response from {1}).',
      alias,
      target
    )
  );
  return false;
}