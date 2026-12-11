import * as assert from "assert";
import * as os from "os";
import * as path from "path";
import { describe, it } from "node:test";
import {
  activeColorOf,
  assertRemotePath,
  favoriteHostIconColorOf,
  findFolderEntry,
  findLocalFolderEntry,
  folderLabel,
  foldersForHost,
  groupSameName,
  hostConnectWarmupOverride,
  hostDefaultFolderOverride,
  hostPatternMatches,
  isLastFolderLabel,
  labelFromDefaultFolder,
  lastFolderRank,
  normalizeHostConnectWarmup,
  normalizeHostIconColors,
  migrateLegacyIconColorFilters,
  normalizeIconColorFilter,
  parseActiveColor,
  projectsRootForHost,
  recentLimit,
  repairPathUnderProjectsRoot,
  sameLocalPath,
  serializeFoldersForJson,
  sortAlphabetical,
  type FoldersFile,
} from "../foldersConfig";

describe("foldersConfig — chemins et recherche", () => {
  it("assertRemotePath impose un chemin POSIX absolu", () => {
    assert.strictEqual(assertRemotePath("  /opt/app "), "/opt/app");
    assert.throws(() => assertRemotePath("opt/app"), /absolute/i);
    assert.throws(() => assertRemotePath("/home/~"), /~/);
  });

  it("folderLabel et sameLocalPath", () => {
    assert.strictEqual(folderLabel({ path: "/x", label: " App " }), "App");
    assert.strictEqual(folderLabel({ path: "/opt/work/app" }), "app");
    const home = os.homedir();
    assert.strictEqual(
      sameLocalPath("~/Documents", path.join(home, "Documents")),
      true
    );
  });

  it("projectsRootForHost et repairPathUnderProjectsRoot", () => {
    const folders: FoldersFile["folders"] = {
      web: [
        { path: "/opt/docker/projects", label: "Projects" },
        { path: "/opt/docker/projects/app-one" },
      ],
    };
    assert.strictEqual(
      projectsRootForHost("web", folders, undefined),
      "/opt/docker/projects"
    );
    assert.strictEqual(
      repairPathUnderProjectsRoot("/opt/docker/foo", "/opt/docker/projects"),
      "/opt/docker/projects/foo"
    );
    assert.strictEqual(
      repairPathUnderProjectsRoot("/opt/docker/projects/foo", "/opt/docker/projects"),
      "/opt/docker/projects/foo"
    );
  });

  it("foldersForHost fusionne les clés sans casse et déduplique", () => {
    const data: FoldersFile = {
      folders: {
        Demo: [{ path: "/a" }],
        demo: [{ path: "/a" }, { path: "/b" }],
      },
    };
    const list = foldersForHost(data, "DEMO");
    assert.strictEqual(list.length, 2);
    assert.ok(findFolderEntry(data, "demo", "/b"));
    const localData: FoldersFile = {
      folders: {},
      local: [
        { VirtualHost: "Prod", path: "~/a" },
        { VirtualHost: "prod", path: "~/b" },
      ],
    };
    assert.ok(findLocalFolderEntry(localData, "PROD", "~/a"));
  });
});

describe("foldersConfig — réglages et motifs", () => {
  it("parseActiveColor et activeColorOf", () => {
    assert.deepStrictEqual(parseActiveColor("#abc"), {
      kind: "hex",
      hex: "#aabbcc",
    });
    assert.deepStrictEqual(parseActiveColor("vert"), {
      kind: "name",
      name: "green",
    });
    assert.deepStrictEqual(activeColorOf(undefined), { kind: "name", name: "green" });
  });

  it("normalizeIconColorFilter et normalizeHostConnectWarmup", () => {
    assert.deepStrictEqual(
      normalizeIconColorFilter({
        scope: "host",
        name: "work-*",
        color: "blue",
      }),
      { scope: "host", name: "work-*", color: "blue" }
    );
    assert.strictEqual(
      normalizeIconColorFilter({ scope: "host", color: "blue" }),
      undefined
    );
    assert.deepStrictEqual(
      normalizeIconColorFilter({
        scope: "folder",
        label: "traefik",
        color: "coral",
      }),
      { scope: "folder", label: "traefik", color: "coral" }
    );
    assert.strictEqual(
      normalizeIconColorFilter({
        scope: "host",
        label: "x",
        color: "blue",
      }),
      undefined
    );
    const migrated = migrateLegacyIconColorFilters([
      { scope: "folder", path: "traefik", color: "coral" },
    ]);
    assert.strictEqual(migrated.changed, true);
    assert.deepStrictEqual(
      normalizeHostConnectWarmup({ "vpn-*": true, "": false, bad: "x" }),
      { "vpn-*": true }
    );
    assert.strictEqual(hostConnectWarmupOverride(
      { folders: {}, defaults: { HostConnectWarmup: { "vpn-*": false } } },
      "vpn-gw"
    ), false);
  });

  it("hostDefaultFolderOverride et serializeFoldersForJson", () => {
    const data: FoldersFile = {
      folders: { demo: [{ path: "/x" }] },
      hostFolderSettings: {
        Demo: { DefaultHostFolder: "/home/USER" },
        empty: { DefaultHostFolder: "" },
      },
    };
    assert.strictEqual(hostDefaultFolderOverride(data, "demo"), "/home/USER");
    assert.strictEqual(hostDefaultFolderOverride(data, "empty"), false);
    const json = serializeFoldersForJson(data);
    const demo = json.demo as { DefaultHostFolder: string; items: unknown[] };
    assert.strictEqual(demo.DefaultHostFolder, "/home/USER");
    assert.strictEqual(demo.items.length, 1);
  });

  it("hostPatternMatches et tri", () => {
    assert.strictEqual(hostPatternMatches("work-*", "work-lab"), true);
    assert.strictEqual(hostPatternMatches("work", "work-lab"), false);
    assert.strictEqual(sortAlphabetical({ folders: {}, defaults: { SortAlphabetical: false } }), false);
    assert.strictEqual(groupSameName(undefined), true);
    assert.strictEqual(lastFolderRank("Projects", undefined), 0);
    assert.strictEqual(isLastFolderLabel("projects", undefined), true);
    assert.strictEqual(recentLimit({ folders: {}, defaults: { RecentLimit: 500 } }), 100);
    assert.strictEqual(recentLimit({ folders: {}, defaults: { RecentLimit: 0 } }), 1);
  });

  it("labelFromDefaultFolder et favoriteHostIconColorOf", () => {
    assert.strictEqual(
      labelFromDefaultFolder("/opt/app", "/opt"),
      "app"
    );
    assert.strictEqual(
      labelFromDefaultFolder("/opt", "/opt"),
      ""
    );
    assert.strictEqual(
      favoriteHostIconColorOf({
        folders: {},
        defaults: { FavoriteHostIconColor: " gold " },
      }),
      "gold"
    );
    assert.deepStrictEqual(
      normalizeHostIconColors({ Demo: "bleu", bad: 1 }),
      { Demo: "blue" }
    );
  });
});