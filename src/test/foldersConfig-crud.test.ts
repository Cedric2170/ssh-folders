import * as assert from "assert";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { after, before, beforeEach, describe, it } from "node:test";
import * as vscode from "vscode";
import { initDevMode } from "../devMode";
import {
  addFolderEntry,
  cachedFoldersFile,
  ensureFoldersFile,
  findFolderEntry,
  invalidateFoldersCache,
  readFoldersFile,
  toggleFolderFavorite,
  toggleHostFavorite,
} from "../foldersConfig";

type VscodeMock = typeof vscode & {
  __setConfig(key: string, value: unknown): void;
  __clearConfig(): void;
};

const vscodeMock = vscode as VscodeMock;

describe("foldersConfig — entrées distantes", () => {
  let configDir = "";
  let configPath = "";

  before(async () => {
    configDir = await fs.mkdtemp(path.join(os.tmpdir(), "ssh-folders-crud-"));
    configPath = path.join(configDir, "ssh-folders.json");
    await fs.writeFile(
      configPath,
      JSON.stringify({ folders: {}, defaults: {} }, null, 2),
      "utf8"
    );
  });

  beforeEach(() => {
    initDevMode({
      extensionMode: vscode.ExtensionMode.Production,
      extensionPath: configDir,
      globalStorageUri: vscode.Uri.file(configDir),
    } as vscode.ExtensionContext);
    vscodeMock.__clearConfig();
    vscodeMock.__setConfig("sshFolders.configPath", configPath);
    invalidateFoldersCache();
  });

  after(async () => {
    vscodeMock.__clearConfig();
    invalidateFoldersCache();
    await fs.rm(configDir, { recursive: true, force: true });
  });

  it("ensureFoldersFile crée le fichier manquant", async () => {
    const missing = path.join(configDir, "new.json");
    vscodeMock.__setConfig("sshFolders.configPath", missing);
    invalidateFoldersCache();
    const created = await ensureFoldersFile();
    assert.strictEqual(created, missing);
    const raw = JSON.parse(await fs.readFile(missing, "utf8"));
    assert.ok(raw.defaults);
  });

  it("addFolderEntry et toggleFolderFavorite", async () => {
    await addFolderEntry("demo", { path: "/opt/app", label: "App" });
    invalidateFoldersCache();
    const data = await readFoldersFile();
    assert.ok(findFolderEntry(data, "demo", "/opt/app"));
    assert.strictEqual(cachedFoldersFile()?.folders.demo?.length, 1);
    const fav = await toggleFolderFavorite("demo", "/opt/app");
    assert.strictEqual(fav, true);
    invalidateFoldersCache();
    assert.strictEqual(
      findFolderEntry(await readFoldersFile(), "demo", "/opt/app")?.favorite,
      true
    );
  });

  it("complète Source et réécrit un tableau legacy", async () => {
    await fs.writeFile(
      configPath,
      JSON.stringify(
        {
          folders: {
            "HEIG-Mon-01": [{ path: "/opt/docker/projects", label: "Projects" }],
            Kept: {
              Source: "ssh-kept",
              items: [{ path: "/kept" }],
            },
          },
          defaults: {},
        },
        null,
        2
      ),
      "utf8"
    );
    invalidateFoldersCache();
    const data = await readFoldersFile();
    assert.strictEqual(
      data.hostFolderSettings?.["HEIG-Mon-01"]?.Source,
      "HEIG-Mon-01"
    );
    assert.strictEqual(data.hostFolderSettings?.Kept?.Source, "ssh-kept");
    assert.ok(findFolderEntry(data, "ssh-kept", "/kept"));
    const raw = JSON.parse(await fs.readFile(configPath, "utf8")) as {
      folders: Record<string, { Source?: string; items?: unknown[] }>;
    };
    assert.strictEqual(raw.folders["HEIG-Mon-01"]?.Source, "HEIG-Mon-01");
    assert.ok(Array.isArray(raw.folders["HEIG-Mon-01"]?.items));
    assert.strictEqual(raw.folders.Kept?.Source, "ssh-kept");
    const bak = await fs.readFile(`${configPath}.source.bak`, "utf8");
    assert.ok(bak.includes("HEIG-Mon-01"));
  });

  it("toggleHostFavorite sur defaults.FavoriteHosts", async () => {
    const added = await toggleHostFavorite("work-lab");
    assert.strictEqual(added, true);
    invalidateFoldersCache();
    const data = await readFoldersFile();
    assert.ok(
      data.defaults?.FavoriteHosts?.some((name) => name.toLowerCase() === "work-lab")
    );
    await toggleHostFavorite("work-lab");
    invalidateFoldersCache();
    const after = await readFoldersFile();
    assert.ok(
      !after.defaults?.FavoriteHosts?.some(
        (name) => name.toLowerCase() === "work-lab"
      )
    );
  });
});