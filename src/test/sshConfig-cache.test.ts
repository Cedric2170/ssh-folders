import * as assert from "assert";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { after, before, describe, it } from "node:test";
import * as vscode from "vscode";
import { initDevMode } from "../devMode";
import {
  cachedHostAliases,
  initHostCache,
  listHostAliases,
  reloadHostAliases,
} from "../sshConfig";

type VscodeMock = typeof vscode & {
  __setConfig(key: string, value: unknown): void;
  __clearConfig(): void;
};

const vscodeMock = vscode as VscodeMock;

describe("sshConfig — cache alias", () => {
  let configDir = "";
  let configPath = "";
  const memento = new Map<string, unknown>();

  before(async () => {
    configDir = await fs.mkdtemp(path.join(os.tmpdir(), "ssh-folders-cache-"));
    configPath = path.join(configDir, "config");
    await fs.writeFile(configPath, "Host lab\n  HostName x\n", "utf8");
    initDevMode({
      extensionMode: vscode.ExtensionMode.Production,
      extensionPath: configDir,
      globalStorageUri: vscode.Uri.file(configDir),
    } as vscode.ExtensionContext);
    vscodeMock.__setConfig("remote.SSH.configFile", configPath);
  });

  after(async () => {
    vscodeMock.__clearConfig();
    await fs.rm(configDir, { recursive: true, force: true });
  });

  it("initHostCache restaure aliases persistés", async () => {
    const state = {
      get<T>(key: string) {
        return memento.get(key) as T | undefined;
      },
      async update(key: string, value: unknown) {
        memento.set(key, value);
      },
      keys() {
        return [...memento.keys()];
      },
    } as unknown as vscode.Memento;
    initHostCache(state);
    const aliases = await listHostAliases();
    assert.deepStrictEqual(aliases, ["lab"]);
    assert.deepStrictEqual(cachedHostAliases(), ["lab"]);
    const again = await reloadHostAliases();
    assert.deepStrictEqual(again, ["lab"]);
  });
});