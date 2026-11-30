const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const vsixReadmePath = path.join(root, "vsix", "README.md");
const changelogPath = path.join(root, "CHANGELOG.md");
const publicReadmePath = path.join(root, "README.md");

const PUBLIC_START = "<!-- latest-changelog:start -->";
const PUBLIC_END = "<!-- latest-changelog:end -->";

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function currentBranch() {
  try {
    return git(["branch", "--show-current"]);
  } catch {
    return "";
  }
}

function countVersionSections(readme) {
  return readme.split("\n").filter((line) => /^## \d/.test(line)).length;
}

/** Sur main, vsix/ n'est pas dans Git : recharger le journal depuis dev si tronqué. */
function seedJournalFromDevIfNeeded() {
  let text = "";
  if (fs.existsSync(vsixReadmePath)) {
    text = fs.readFileSync(vsixReadmePath, "utf8");
    if (countVersionSections(text) >= 2) {
      return;
    }
  }
  try {
    const fromDev = git(["show", "dev:vsix/README.md"]);
    if (fromDev && countVersionSections(fromDev) >= 2) {
      fs.mkdirSync(path.dirname(vsixReadmePath), { recursive: true });
      fs.writeFileSync(
        vsixReadmePath,
        fromDev.endsWith("\n") ? fromDev : `${fromDev}\n`,
        "utf8"
      );
    }
  } catch {
    // pas de ref dev (hors dépôt)
  }
}

function versionOfPackage() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  if (!pkg.version || typeof pkg.version !== "string") {
    throw new Error("version absente de package.json");
  }
  return pkg.version;
}

/** Versions Marketplace publiables : `x.y.z` sans suffixe `-1`, `-2`, etc. */
function isPublishedVersion(version) {
  return /^\d+\.\d+\.\d+$/.test(version);
}

function hasSection(readme, version) {
  return readme.split("\n").some((line) => line === `## ${version}`);
}

function extractSectionBody(readme, version) {
  const lines = readme.split("\n");
  const start = lines.findIndex((line) => line === `## ${version}`);
  if (start < 0) {
    return undefined;
  }
  let end = start + 1;
  while (end < lines.length && !/^## /.test(lines[end])) {
    end += 1;
  }
  return lines
    .slice(start + 1, end)
    .join("\n")
    .replace(/^\n+/, "")
    .replace(/\n+$/, "");
}

/** Journal interne uniquement — jamais pour README / CHANGELOG publics. */
function commitBullets(fromSha) {
  const branch = currentBranch();
  const logRef = branch === "main" ? "dev" : "HEAD";
  let log = "";
  try {
    const args = fromSha
      ? ["log", `${fromSha}..${logRef}`, "--pretty=format:%s"]
      : ["log", logRef, "-25", "--pretty=format:%s"];
    log = git(args);
  } catch {
    log = "";
  }
  const lines = log
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^v\d+\.\d+\.\d+(-\d+)?$/.test(line));
  if (lines.length === 0) {
    return "- Compilation de cette version.\n";
  }
  return lines.map((line) => `- ${line}`).join("\n") + "\n";
}

function insertSection(readme, version, body, sha) {
  const section = `## ${version}\n\n${body}\n`;
  const rev = `<!-- rev:${sha} -->`;
  if (readme.includes("<!-- rev:")) {
    const next = readme.replace(/<!-- rev:[0-9a-f]+ -->/, `${rev}\n\n${section.trim()}\n`);
    return next.endsWith("\n") ? next : `${next}\n`;
  }
  const trimmed = readme.replace(/\s*$/, "");
  return `${trimmed}\n\n${rev}\n\n${section}`;
}

function publicChangelogBlock(version, body) {
  const bullets = body.trimEnd();
  return [
    PUBLIC_START,
    `### ${version}`,
    "",
    bullets,
    PUBLIC_END,
  ].join("\n");
}

/**
 * What's New public : copie uniquement depuis CHANGELOG.md (déjà rédigé).
 * Interdit : messages de commit, todo, notes internes.
 */
function updatePublicReadme(version, body) {
  if (!fs.existsSync(publicReadmePath)) {
    throw new Error(`README.md introuvable : ${publicReadmePath}`);
  }
  const existing = fs.readFileSync(publicReadmePath, "utf8");
  const block = publicChangelogBlock(version, body);
  const section =
    [
      "## What's New",
      "",
      "Dernière version uniquement. Historique complet : onglet **Changelog** du Marketplace (`CHANGELOG.md`).",
      "",
      block,
    ].join("\n") + "\n\n";

  let next;
  if (/^## What's New\s*$/m.test(existing) && existing.includes(PUBLIC_END)) {
    next = existing.replace(
      /## What's New\n[\s\S]*?<!-- latest-changelog:end -->\n*/,
      section
    );
  } else if (
    /^## Nouveautés \/ What's new\s*$/m.test(existing) &&
    existing.includes(PUBLIC_END)
  ) {
    next = existing.replace(
      /## Nouveautés \/ What's new\n[\s\S]*?<!-- latest-changelog:end -->\n*/,
      section
    );
  } else if (existing.includes(PUBLIC_START) && existing.includes(PUBLIC_END)) {
    next = existing.replace(
      new RegExp(`${PUBLIC_START}[\\s\\S]*?${PUBLIC_END}`),
      block
    );
  } else if (/^## Français\s*$/m.test(existing)) {
    next = existing.replace(/^## Français\s*$/m, `${section}\n## Français`);
  } else {
    const trimmed = existing.replace(/\s*$/, "");
    next = `${trimmed}\n\n${section}`;
  }

  fs.writeFileSync(
    publicReadmePath,
    next.endsWith("\n") ? next : `${next}\n`,
    "utf8"
  );
}

function ensureVsixSection(version) {
  fs.mkdirSync(path.dirname(vsixReadmePath), { recursive: true });
  const existing = fs.existsSync(vsixReadmePath)
    ? fs.readFileSync(vsixReadmePath, "utf8")
    : "# SSH - Folders\n\nJournal **interne** de chaque build empaqueté (y compris `x.y.z-1`).\nLes messages de commit restent ici uniquement — jamais dans README.md / CHANGELOG.md.\n";

  if (hasSection(existing, version)) {
    const body = extractSectionBody(existing, version);
    if (!body) {
      throw new Error(`section ## ${version} vide dans vsix/README.md`);
    }
    return body;
  }

  const revMatch = existing.match(/<!-- rev:([0-9a-f]+) -->/);
  const fromSha = revMatch ? revMatch[1] : "";
  let sha = "";
  try {
    sha = git(["rev-parse", "HEAD"]);
  } catch {
    sha = "";
  }
  const body = commitBullets(fromSha).trimEnd();
  const next = insertSection(existing, version, body, sha);
  fs.writeFileSync(vsixReadmePath, next.endsWith("\n") ? next : `${next}\n`, "utf8");
  return body;
}

/**
 * Docs publics : CHANGELOG.md doit déjà contenir ## x.y.z (rédigé à la main).
 * On synchronise What's New depuis ce texte — on n'écrit jamais le git log ici.
 */
function syncPublicFromChangelog(version) {
  if (!fs.existsSync(changelogPath)) {
    throw new Error(
      `CHANGELOG.md manquant. Rédiger ## ${version} (résumé public) avant npm run package.`
    );
  }
  const changelog = fs.readFileSync(changelogPath, "utf8");
  if (!hasSection(changelog, version)) {
    throw new Error(
      `CHANGELOG.md sans section ## ${version}. Rédiger un résumé public orienté utilisateurs (pas les messages de commit / todo) avant npm run package.`
    );
  }
  const body = extractSectionBody(changelog, version);
  if (!body || !body.trim()) {
    throw new Error(`CHANGELOG.md : section ## ${version} vide.`);
  }
  updatePublicReadme(version, body);
}

function main() {
  const version = versionOfPackage();
  seedJournalFromDevIfNeeded();
  // Journal interne seulement (peut lister les commits).
  ensureVsixSection(version);
  // Public : uniquement depuis CHANGELOG.md déjà rédigé.
  if (isPublishedVersion(version)) {
    syncPublicFromChangelog(version);
  }
}

main();
