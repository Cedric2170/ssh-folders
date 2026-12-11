import * as assert from "assert";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { after, before, describe, it } from "node:test";
import * as vscode from "vscode";
import { initDevMode } from "../devMode";
import {
  activeRemoteFolders,
  activeRemotePathForHost,
  canonicalHostAlias,
  currentSshHost,
  defaultFolderKnownOnHost,
  getSshConfigPath,
  hostFromRemoteAuthority,
  isActiveRemoteFolder,
  isActiveSshHost,
  isCachedSshSource,
  listHostAliases,
  sameHost,
  sameRemotePath,
  sshHostNameForHost,
  sshRemoteAuthority,
  sshUserForHost,
} from "../sshConfig";

type VscodeMock = typeof vscode & {
  __setConfig(key: string, value: unknown): void;
  __clearConfig(): void;
  __setWorkspaceFolders(
    folders: Array<{ uri: ReturnType<typeof vscode.Uri.parse> }>
  ): void;
};

const vscodeMock = vscode as VscodeMock;

describe("sshConfig — identité hôte et autorité", () => {
  it("sameHost ignore la casse", () => {
    assert.strictEqual(sameHost("Demo", "demo"), true);
    assert.strictEqual(sameHost("a", "b"), false);
  });

  it("sshRemoteAuthority ↔ hostFromRemoteAuthority", () => {
    const alias = "work-lab";
    const authority = sshRemoteAuthority(alias);
    assert.ok(authority.startsWith("ssh-remote+"));
    assert.strictEqual(hostFromRemoteAuthority(authority), alias);
    assert.strictEqual(hostFromRemoteAuthority(undefined), undefined);
    assert.strictEqual(hostFromRemoteAuthority("file:///tmp"), undefined);
    assert.strictEqual(hostFromRemoteAuthority("ssh-remote+plain-alias"), "plain-alias");
  });

  it("sameRemotePath normalise slashes et espaces", () => {
    assert.strictEqual(sameRemotePath("/a/b/", "/a/b"), true);
    assert.strictEqual(sameRemotePath("  /x  ", "/x"), true);
    assert.strictEqual(sameRemotePath("/a", "/b"), false);
  });
});

describe("sshConfig — dossiers actifs (mock workspace)", () => {
  after(() => {
    vscodeMock.__setWorkspaceFolders([]);
  });

  it("détecte hôte et dossier distant ouverts", () => {
    const authority = sshRemoteAuthority("Demo-Docker");
  const folderUri = vscode.Uri.parse(
      `vscode-remote://${authority}/opt/app`
    );
    vscodeMock.__setWorkspaceFolders([{ uri: folderUri }]);

    const active = activeRemoteFolders();
    assert.strictEqual(active.length, 1);
    assert.strictEqual(active[0].host, "Demo-Docker");
    assert.strictEqual(active[0].path, "/opt/app");

    assert.strictEqual(isActiveSshHost("demo-docker"), true);
    assert.strictEqual(isActiveSshHost("other"), false);
    assert.strictEqual(isActiveRemoteFolder("demo-docker", "/opt/app"), true);
    assert.strictEqual(isActiveRemoteFolder("demo-docker", "/other"), false);
    assert.strictEqual(activeRemotePathForHost("demo-docker"), "/opt/app");
    assert.strictEqual(currentSshHost(), "Demo-Docker");
  });
});

describe("sshConfig — defaultFolderKnownOnHost", () => {
  it("reconnaît ouvert ou enregistré sous le défaut", () => {
    assert.strictEqual(
      defaultFolderKnownOnHost("/opt/projects", "/opt/projects/app", []),
      true
    );
    assert.strictEqual(
      defaultFolderKnownOnHost("/opt/projects", undefined, ["/opt/projects/x"]),
      true
    );
    assert.strictEqual(
      defaultFolderKnownOnHost("/opt/projects", "/home/user", ["/home/user"]),
      false
    );
  });
});

describe("sshConfig — parse ~/.ssh/config", () => {
  let configDir = "";
  let configPath = "";

  before(async () => {
    configDir = await fs.mkdtemp(path.join(os.tmpdir(), "ssh-folders-ssh-"));
    configPath = path.join(configDir, "config");
    await fs.writeFile(
      configPath,
      [
        "Host demo-docker",
        "  HostName example.com",
        "",
        "Host work-*",
        "  User alice",
        "",
        "Host *",
        "  # wildcard ignoré",
        "",
      ].join("\n"),
      "utf8"
    );
    initDevMode({
      extensionMode: vscode.ExtensionMode.Production,
      extensionPath: configDir,
      globalStorageUri: vscode.Uri.file(configDir),
    } as vscode.ExtensionContext);
    vscodeMock.__clearConfig();
    vscodeMock.__setConfig("sshFolders.configPath", path.join(configDir, "x.json"));
    vscodeMock.__setConfig("remote.SSH.configFile", configPath);
  });

  after(async () => {
    vscodeMock.__clearConfig();
    await fs.rm(configDir, { recursive: true, force: true });
  });

  it("getSshConfigPath respecte remote.SSH.configFile", () => {
    assert.strictEqual(getSshConfigPath(), configPath);
    assert.strictEqual(isCachedSshSource(configPath), true);
  });

  it("listHostAliases extrait les hôtes concrets", async () => {
    const aliases = await listHostAliases();
    assert.deepStrictEqual(aliases, ["demo-docker"]);
    assert.strictEqual(await canonicalHostAlias("DEMO-DOCKER"), "demo-docker");
  });

  it("sshUserForHost lit la directive User", async () => {
    assert.strictEqual(await sshUserForHost("demo-docker"), os.userInfo().username);
  });

  it("sshHostNameForHost lit la directive HostName", async () => {
    assert.strictEqual(await sshHostNameForHost("demo-docker"), "example.com");
    assert.strictEqual(await sshHostNameForHost("unknown-alias"), "unknown-alias");
  });
});