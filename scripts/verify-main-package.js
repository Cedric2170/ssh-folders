"use strict";

/**
 * Vérifie que l’arbre courant (surtout main) est empaquetable sans src/test.
 * Appelé depuis prepackage-check.js sur main.
 */
const fs = require("fs");
const path = require("path");

const FORBIDDEN = [
  "src",
  "test",
  path.join("out", "test"),
];

const ALLOWED_SCRIPTS = new Set([
  "scripts/vsix-readme.js",
  "scripts/prepackage-check.js",
  "scripts/vscode-prepublish.js",
  "scripts/verify-main-package.js",
]);

function existsWithContent(rel) {
  if (!fs.existsSync(rel)) {
    return false;
  }
  const stat = fs.statSync(rel);
  if (stat.isDirectory()) {
    return fs.readdirSync(rel).length > 0;
  }
  return true;
}

function listExtraScripts() {
  if (!fs.existsSync("scripts")) {
    return [];
  }
  return fs
    .readdirSync("scripts")
    .map((name) => `scripts/${name}`)
    .filter((p) => fs.statSync(p).isFile())
    .filter((p) => !ALLOWED_SCRIPTS.has(p));
}

let failed = false;

for (const rel of FORBIDDEN) {
  if (existsWithContent(rel)) {
    console.error(`Interdit pour publish (main / VSIX) : ${rel}/`);
    failed = true;
  }
}

for (const rel of ALLOWED_SCRIPTS) {
  if (!fs.existsSync(rel)) {
    console.error(`Script requis pour package / publish manquant sur main : ${rel}`);
    failed = true;
  }
}

const extraScripts = listExtraScripts();
if (extraScripts.length > 0) {
  console.error("Scripts non attendus sur main (publish uniquement) :");
  for (const p of extraScripts) {
    console.error(`  ${p}`);
  }
  failed = true;
}

const requiredOut = [
  "out/extension.js",
  "out/foldersConfig.js",
  "out/treeProvider.js",
];
for (const rel of requiredOut) {
  if (!fs.existsSync(rel)) {
    console.error(`Fichier extension manquant : ${rel}`);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}