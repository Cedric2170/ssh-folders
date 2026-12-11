import * as assert from "assert";
import { describe, it } from "node:test";
import { icmpPingTarget } from "../hostReachability";

describe("hostReachability", () => {
  it("icmpPingTarget répond sur localhost", async () => {
    assert.strictEqual(await icmpPingTarget("127.0.0.1"), true);
  });

  it("icmpPingTarget échoue vite sur une cible invalide", async () => {
    const start = Date.now();
    assert.strictEqual(
      await icmpPingTarget("192.0.2.1"),
      false,
      "adresse TEST-NET-1 sans route"
    );
    assert.ok(Date.now() - start < 5000);
  });
});