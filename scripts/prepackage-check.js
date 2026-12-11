"use strict";

const fs = require("fs");
const { execSync } = require("child_process");

let branch = "";
try {
  branch = execSync("git branch --show-current", { encoding: "utf8" }).trim();
} catch {
  branch = "";
}

const hasVsixReadme = fs.existsSync("scripts/vsix-readme.js");
const hasOut = fs.existsSync("out/extension.js");

if (!hasVsixReadme) {
  console.error("scripts/vsix-readme.js manquant.");
  process.exit(1);
}

if (branch === "main") {
  if (!hasOut) {
    console.error(
      "Sur main : out/ attendu (même contenu que le commit de release). Refaire release:main depuis dev si besoin."
    );
    process.exit(1);
  }
  require("./verify-main-package.js");
  console.log("prepackage (main) : arbre OK pour VSIX (pas de src/ ni test/).");
  process.exit(0);
}

if (branch === "dev") {
  process.exit(0);
}

console.error(
  "package / publish : utiliser la branche dev (développement) ou main (après release, npm ci)."
);
process.exit(1);