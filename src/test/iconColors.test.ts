import * as assert from "assert";
import { describe, it } from "node:test";
import * as vscode from "vscode";
import { ICON_PALETTE_NAMES } from "../foldersConfig";
import { themeColorForPalette } from "../iconColors";

describe("iconColors — ThemeColor", () => {
  it("mappe chaque palette vers un id thème", () => {
    for (const name of ICON_PALETTE_NAMES) {
      const color = themeColorForPalette(name);
      assert.ok(color instanceof vscode.ThemeColor);
      assert.ok(typeof color.id === "string" && color.id.length > 0);
    }
  });
});