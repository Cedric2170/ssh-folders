import * as assert from "assert";
import { describe, it } from "node:test";
import { runConnectWarmupIfNeeded } from "../connectWarmup";

describe("connectWarmup", () => {
  it("ne fait rien si désactivé pour l'alias", async () => {
    await assert.doesNotReject(() =>
      runConnectWarmupIfNeeded("demo", { folders: {}, defaults: {} })
    );
  });
});