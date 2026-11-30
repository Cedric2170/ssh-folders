import * as assert from "assert";
import { afterEach, describe, it } from "node:test";
import * as vscode from "vscode";
import { initDevMode } from "../devMode";
import {
  getViewMode,
  holdViewMode,
  releaseViewMode,
  rememberViewMode,
  viewTitle,
} from "../treeProvider";

type VscodeMock = typeof vscode & {
  __setConfig(key: string, value: unknown): void;
  __clearConfig(): void;
};

const vscodeMock = vscode as VscodeMock;

describe("treeProvider — mode de vue", () => {
  afterEach(() => {
    releaseViewMode();
    vscodeMock.__clearConfig();
    initDevMode({
      extensionMode: vscode.ExtensionMode.Production,
      extensionPath: "/tmp",
      globalStorageUri: vscode.Uri.file("/tmp"),
    } as vscode.ExtensionContext);
  });

  it("getViewMode lit la config ou la mémoire", () => {
    vscodeMock.__setConfig("sshFolders.view", "recent");
    assert.strictEqual(getViewMode(), "recent");
    rememberViewMode("byFolder");
    assert.strictEqual(getViewMode(), "byFolder");
    releaseViewMode();
    vscodeMock.__setConfig("sshFolders.view", "byFolder");
    holdViewMode();
    vscodeMock.__setConfig("sshFolders.view", "byHost");
    assert.strictEqual(getViewMode(), "byFolder");
    releaseViewMode();
    assert.strictEqual(getViewMode(), "byHost");
  });

  it("viewTitle selon le mode", () => {
    assert.ok(viewTitle("byHost").includes("SSH"));
    assert.ok(viewTitle("byFolder").includes("Folders"));
    assert.ok(viewTitle("recent").includes("Recent"));
  });
});