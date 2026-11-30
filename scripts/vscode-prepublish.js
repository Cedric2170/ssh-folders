"use strict";

const fs = require("fs");
const { execSync } = require("child_process");

function hasDevTree() {
  return fs.existsSync("tsconfig.json") && fs.existsSync("src/extension.ts");
}

function requireOut() {
  if (!fs.existsSync("out/extension.js")) {
    console.error(
      "out/extension.js absent — sur dev : npm run compile ; sur main : republier via release:main depuis dev."
    );
    process.exit(1);
  }
}

if (hasDevTree()) {
  execSync("npm run compile", { stdio: "inherit" });
} else {
  requireOut();
  const outTest = "out/test";
  if (fs.existsSync(outTest)) {
    fs.rmSync(outTest, { recursive: true, force: true });
    console.log("vscode:prepublish (main) : out/test retiré.");
  }
  console.log("vscode:prepublish (main) : out/ versionné, compilation ignorée.");
}