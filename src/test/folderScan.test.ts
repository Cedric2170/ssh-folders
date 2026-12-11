import * as assert from "assert";
import { describe, it } from "node:test";
import {
  localChildPath,
  namesFromFindOutput,
  remoteChildPath,
  scanChildNames,
} from "../folderScan";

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
