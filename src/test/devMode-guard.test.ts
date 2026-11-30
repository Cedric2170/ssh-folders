import * as assert from "assert";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { after, before, describe, it } from "node:test";
import * as vscode from "vscode";
import { assertDevWritePath, initDevMode } from "../devMode";

describe("devMode — assertDevWritePath", () => {
  let sandbox = "";

  before(async () => {
    sandbox = await fs.mkdtemp(path.join(os.tmpdir(), "ssh-folders-sandbox-"));
    await fs.mkdir(path.join(sandbox, ".vscode"), { recursive: true });
    await fs.writeFile(
      path.join(sandbox, ".vscode", "ssh-folders-dev.mode"),
      "sandbox\n",
      "utf8"
    );
    initDevMode({
      extensionMode: vscode.ExtensionMode.Development,
      extensionPath: sandbox,
      globalStorageUri: vscode.Uri.file(path.join(sandbox, "store", "ext")),
    } as vscode.ExtensionContext);
  });

  after(async () => {
    initDevMode({
      extensionMode: vscode.ExtensionMode.Production,
      extensionPath: sandbox,
      globalStorageUri: vscode.Uri.file(sandbox),
    } as vscode.ExtensionContext);
    await fs.rm(sandbox, { recursive: true, force: true });
  });

  it("autorise l'écriture dans le bac à sable", () => {
    const allowed = path.join(sandbox, "store", "ext", "ssh-folders-dev", "config");
    assert.doesNotThrow(() => assertDevWritePath(allowed));
  });

  it("refuse ~/.ssh réel", () => {
    const homeSsh = path.join(os.homedir(), ".ssh", "config");
    assert.throws(() => assertDevWritePath(homeSsh), /Dev mode/i);
  });
});