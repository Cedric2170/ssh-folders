import * as vscode from "vscode";
import {
  connectWarmupEnabled,
  connectWarmupOptions,
  type FoldersFile,
} from "./foldersConfig";
import { ensureHostReachableByPing } from "./hostReachability";
import { sshConnectProbe } from "./projectFolder";

function delay(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Exécute des sondes SSH locales avant Remote-SSH lorsque le routage (VPN, bastion…)
 * exige souvent une première tentative « à vide ».
 */
export async function runConnectWarmupIfNeeded(
  alias: string,
  data: FoldersFile | undefined
): Promise<boolean> {
  if (!connectWarmupEnabled(data, alias)) {
    return true;
  }
  if (!(await ensureHostReachableByPing(alias))) {
    return false;
  }
  const { attempts, delayMs } = connectWarmupOptions(data);
  const title = vscode.l10n.t("Warming up SSH route for {0}…", alias);

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title,
      cancellable: false,
    },
    async (progress) => {
      for (let i = 0; i < attempts; i++) {
        progress.report({
          message: vscode.l10n.t("Attempt {0} of {1}", i + 1, attempts),
        });
        await sshConnectProbe(alias, "true");
        if (i < attempts - 1) {
          await delay(delayMs);
        }
      }
    }
  );
  return true;
}