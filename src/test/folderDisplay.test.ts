import * as assert from "assert";
import { describe, it } from "node:test";
import {
  compareText,
  displayFolderName,
  sortHostAliases,
  titleCaseName,
} from "../folderDisplay";

describe("folderDisplay — libellés et tri", () => {
  it("titleCaseName respecte espaces et tirets", () => {
    assert.strictEqual(titleCaseName("app-one"), "App-One");
    assert.strictEqual(titleCaseName("déjà vu"), "Déjà Vu");
  });

  it("displayFolderName utilise label ou basename", () => {
    assert.strictEqual(
      displayFolderName({ path: "/opt/x", label: "mon app" }),
      "Mon App"
    );
    assert.strictEqual(
      displayFolderName({ path: "/opt/data/shared" }),
      "Shared"
    );
  });

  it("compareText et sortHostAliases", () => {
    assert.ok(compareText("b", "a") > 0);
    assert.deepStrictEqual(
      sortHostAliases(["zeta", "Alpha", "beta"]),
      ["Alpha", "beta", "zeta"]
    );
  });
});