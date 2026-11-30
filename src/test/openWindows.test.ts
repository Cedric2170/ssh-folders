import * as assert from "assert";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { after, before, describe, it } from "node:test";
import * as vscode from "vscode";
import { sshRemoteAuthority } from "../sshConfig";
import {
  isFolderInOpenWindow,
  isHostInOpenWindow,
  openRemotePathForHost,
  watchOpenWindows,
} from "../openWindows";

describe("openWindows — storage.json", () => {
  let storageRoot = "";
  let globalStorage = "";
  let dispose: { dispose(): void } | undefined;

  before(async () => {
    storageRoot = await fs.mkdtemp(path.join(os.tmpdir(), "ssh-folders-store-"));
    globalStorage = path.join(storageRoot, "globalStorage", "cedric217.ssh-folders");
    await fs.mkdir(globalStorage, { recursive: true });
    const authority = sshRemoteAuthority("work-prod");
    const folderUri = `vscode-remote://${authority}/opt/app`;
    await fs.writeFile(
      path.join(storageRoot, "globalStorage", "storage.json"),
      JSON.stringify({
        windowsState: {
          openedWindows: [{ folder: folderUri }],
          lastActiveWindow: {
            remoteAuthority: sshRemoteAuthority("bastion"),
          },
        },
      }),
      "utf8"
    );
    dispose = watchOpenWindows(
      { globalStorageUri: vscode.Uri.file(globalStorage) } as vscode.ExtensionContext,
      () => {}
    );
  });

  after(() => {
    dispose?.dispose();
  });

  it("détecte hôtes et dossiers ouverts ailleurs", () => {
    assert.strictEqual(isHostInOpenWindow("work-prod"), true);
    assert.strictEqual(isHostInOpenWindow("WORK-PROD"), true);
    assert.strictEqual(isHostInOpenWindow("bastion"), true);
    assert.strictEqual(isFolderInOpenWindow("work-prod", "/opt/app"), true);
    assert.strictEqual(isFolderInOpenWindow("work-prod", "/other"), false);
    assert.strictEqual(openRemotePathForHost("work-prod"), "/opt/app");
    assert.strictEqual(openRemotePathForHost("bastion"), undefined);
  });
});