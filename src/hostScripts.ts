import { spawn } from "child_process";
import * as vscode from "vscode";
import {
  hostScriptsForEvent,
  readFoldersFile,
  type FoldersFile,
  type HostScriptWhen,
} from "./foldersConfig";

function runLocalCommand(command: string): void {
  try {
    const child = spawn(command, [], {
      shell: true,
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
    child.unref();
    child.on("error", (error) => {
      void vscode.window.showWarningMessage(
        vscode.l10n.t(
          'SSH - Folders: host script "{0}" failed ({1}).',
          command,
          (error as Error).message
        )
      );
    });
  } catch (error) {
    void vscode.window.showWarningMessage(
      vscode.l10n.t(
        'SSH - Folders: host script "{0}" failed ({1}).',
        command,
        (error as Error).message
      )
    );
  }
}

function runScriptsForHost(
  alias: string,
  when: HostScriptWhen,
  data: FoldersFile
): void {
  for (const entry of hostScriptsForEvent(alias, when, data)) {
    runLocalCommand(entry.command);
  }
}

/** Connexion / déconnexion SSH distante (fenêtre locale, suivi storage.json). */
export function handleRemoteHostSessionChange(
  connected: readonly string[],
  disconnected: readonly string[]
): void {
  void (async () => {
    let data: FoldersFile;
    try {
      data = await readFoldersFile();
    } catch {
      return;
    }
    for (const alias of connected) {
      runScriptsForHost(alias, "connect", data);
    }
    for (const alias of disconnected) {
      runScriptsForHost(alias, "disconnect", data);
    }
  })();
}