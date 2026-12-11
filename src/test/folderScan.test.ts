import * as assert from "assert";
import { describe, it } from "node:test";
import {
  localChildPath,
  namesFromFindOutput,
  remoteChildPath,
  scanChildNames,
} from "../folderScan";
import { orderDefaultsForJson, tidyFoldersData } from "../foldersConfig";

describe("folderScan", () => {
  it("garde les sous-dossiers, y compris ArchiveParents, sans les noms cachés", () => {
    assert.deepStrictEqual(
      scanChildNames(["app-one", "_old", ".git", "app-one", "old"]),
      ["_old", "app-one", "old"]
    );
  });

  it("lit la sortie find et ne descend pas sous un enfant", () => {
    const names = namesFromFindOutput(
      "/opt/docker/projects",
      [
        "/opt/docker/projects/app-one",
        "/opt/docker/projects/_old",
        "/opt/docker/projects/.cache",
        "",
      ].join("\n")
    );
    assert.deepStrictEqual(names, ["_old", "app-one"]);
    assert.strictEqual(
      remoteChildPath("/opt/docker/projects/", "app-one"),
      "/opt/docker/projects/app-one"
    );
  });

  it("construit un chemin local enfant", () => {
    assert.ok(localChildPath("~/Documents", "Notes").includes("Notes"));
  });
});

describe("tidyFoldersData", () => {
  it("ordonne defaults, hôtes et dossiers sans changer l'ordre des filtres", () => {
    const tidy = tidyFoldersData({
      defaults: {
        IconColorFilters: [
          { scope: "folder", color: "green", path: "*shared*" },
          { scope: "folder", color: "grey", archive: true },
        ],
        HostIconColors: { "work-prod": "blue", "demo-web": "teal" },
        ConnectWarmup: true,
        DefaultFolder: "",
      },
      folders: {
        zeta: [{ path: "/z/beta", label: "Beta" }, { path: "/z/alpha", label: "Alpha" }],
        Alpha: [{ path: "/a/two", label: "Two" }, { path: "/a/one" }],
      },
      hostFolderSettings: {
        zeta: { Source: "zeta" },
        Alpha: { Source: "Alpha" },
      },
      local: [
        { VirtualHost: "Prod", path: "~/b", label: "Beta" },
        { VirtualHost: "Dev", path: "~/a", label: "Alpha" },
        { VirtualHost: "Prod", path: "~/a", label: "Alpha" },
      ],
    });
    assert.deepStrictEqual(Object.keys(tidy.defaults ?? {}), [
      "DefaultFolder",
      "HostIconColors",
      "IconColorFilters",
      "ConnectWarmup",
    ]);
    assert.deepStrictEqual(
      tidy.defaults?.IconColorFilters?.map((item) => item.color),
      ["green", "grey"]
    );
    assert.deepStrictEqual(Object.keys(tidy.defaults?.HostIconColors ?? {}), [
      "work-prod",
      "demo-web",
    ]);
    assert.deepStrictEqual(Object.keys(tidy.folders), ["Alpha", "zeta"]);
    assert.deepStrictEqual(
      tidy.folders.zeta.map((item) => item.label),
      ["Alpha", "Beta"]
    );
    assert.deepStrictEqual(
      tidy.local?.map((item) => `${item.VirtualHost}:${item.label}`),
      ["Dev:Alpha", "Prod:Alpha", "Prod:Beta"]
    );
    assert.deepStrictEqual(Object.keys(orderDefaultsForJson({ SortAlphabetical: true })), [
      "SortAlphabetical",
    ]);
  });
});
