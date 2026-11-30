import * as assert from "assert";
import { beforeEach, describe, it } from "node:test";
import {
  formatRelativeAccess,
  initRecentAccess,
  listRecentAccess,
  recordAccess,
  removeAccess,
} from "../recentAccess";

describe("recentAccess — mémoire", () => {
  beforeEach(() => {
    initRecentAccess({} as import("vscode").Memento, undefined, true);
  });

  it("enregistre, déduplique et limite", async () => {
    await recordAccess({ kind: "host", alias: "demo" });
    await recordAccess({ kind: "folder", alias: "demo", path: "/opt/a" });
    await recordAccess({ kind: "host", alias: "demo" });
    const list = listRecentAccess(10);
    assert.strictEqual(list.length, 2);
    assert.strictEqual(list[0].alias, "demo");
    assert.strictEqual(list[0].kind, "host");
  });

  it("distingue local et scopes path", async () => {
    await recordAccess({ kind: "folder", alias: "Prod", path: "~/a", local: true });
    await recordAccess({ kind: "folder", alias: "demo", path: "/opt/a" });
    assert.strictEqual(listRecentAccess().length, 2);
    await removeAccess({ kind: "folder", alias: "Prod", path: "~/a", local: true });
    assert.strictEqual(listRecentAccess().length, 1);
  });

  it("ignore folder sans path", async () => {
    await recordAccess({ kind: "folder", alias: "x" });
    assert.strictEqual(listRecentAccess().length, 0);
  });

  it("formatRelativeAccess", () => {
    const now = Date.now();
    assert.strictEqual(formatRelativeAccess(now - 30_000, now), "just now");
    assert.ok(formatRelativeAccess(now - 120_000, now).includes("min"));
    assert.ok(formatRelativeAccess(now - 3_600_000, now).includes("h"));
    assert.strictEqual(formatRelativeAccess(now - 86_400_000, now), "yesterday");
  });
});