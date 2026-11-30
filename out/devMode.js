"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDevMode = initDevMode;
exports.isDevMode = isDevMode;
exports.devSshConfigPath = devSshConfigPath;
exports.devFoldersConfigPath = devFoldersConfigPath;
exports.assertDevWritePath = assertDevWritePath;
exports.prepareDevSandbox = prepareDevSandbox;
const fs = __importStar(require("fs"));
const fsPromises = __importStar(require("fs/promises"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const ENV_NAME = "SSH_FOLDERS_DEV";
/** Force la recopie des exemples par-dessus le bac à sable existant. */
const RESET_ENV_NAME = "SSH_FOLDERS_DEV_RESET";
/** Fichier local (écrit par npm / tâches) : `real` ou `sandbox`. Prioritaire sur l'env. */
const MODE_FILE = path.join(".vscode", "ssh-folders-dev.mode");
let enabled = false;
let sandboxRoot = "";
let sshConfigPath = "";
let foldersConfigPath = "";
function isInside(root, target) {
    const rel = path.relative(root, target);
    return (rel === "" ||
        (!rel.startsWith(`..${path.sep}`) && rel !== ".." && !path.isAbsolute(rel)));
}
/**
 * Lit le mode demandé pour l'hôte de développement.
 * Le fichier `.vscode/ssh-folders-dev.mode` prime sur `SSH_FOLDERS_DEV` :
 * l'env peut rester collée au process Cursor après un ancien lancement.
 * Absent / `real` → JSON réel. `sandbox` → exemples. Un VSIX ignore tout ça.
 */
function wantSandbox(extensionPath) {
    const marker = path.join(extensionPath, MODE_FILE);
    try {
        const mode = fs.readFileSync(marker, "utf8").trim().toLowerCase();
        if (mode === "sandbox") {
            return true;
        }
        if (mode === "real") {
            return false;
        }
    }
    catch {
        // pas de marqueur
    }
    return process.env[ENV_NAME] === "1";
}
/**
 * Bac à sable (exemples/) seulement en Development + mode `sandbox`
 * (fichier marqueur ou SSH_FOLDERS_DEV=1). Par défaut : fichiers réels.
 */
function initDevMode(context) {
    enabled =
        context.extensionMode === vscode.ExtensionMode.Development &&
            wantSandbox(context.extensionPath);
    if (!enabled) {
        sandboxRoot = "";
        sshConfigPath = "";
        foldersConfigPath = "";
        return false;
    }
    sandboxRoot = path.join(context.globalStorageUri.fsPath, "ssh-folders-dev");
    sshConfigPath = path.join(sandboxRoot, "config");
    foldersConfigPath = path.join(sandboxRoot, "ssh-folders.json");
    return true;
}
function isDevMode() {
    return enabled;
}
function devSshConfigPath() {
    return sshConfigPath;
}
function devFoldersConfigPath() {
    return foldersConfigPath;
}
/** Refuse toute écriture hors du bac à sable, en particulier sous ~/.ssh. */
function assertDevWritePath(filePath) {
    if (!enabled) {
        return;
    }
    const root = path.resolve(sandboxRoot);
    const resolved = path.resolve(filePath);
    const userSsh = path.resolve(path.join(os.homedir(), ".ssh"));
    if (!sandboxRoot || !isInside(root, resolved) || isInside(userSsh, resolved)) {
        throw new Error(vscode.l10n.t("Dev mode: refused to write this file. ~/.ssh and the repo are not modified."));
    }
}
async function copyIfMissingOrReset(src, dest, reset) {
    assertDevWritePath(dest);
    if (!reset) {
        try {
            await fsPromises.access(dest);
            return;
        }
        catch {
            // absent → seed
        }
    }
    await fsPromises.copyFile(src, dest);
}
/**
 * Initialise le bac à sable depuis `examples/` s'il est vide.
 * Les ajouts (dossiers, libellés…) sont conservés entre F5 / relances.
 * Recopie forcée si `SSH_FOLDERS_DEV_RESET=1` (script `dev:host:exemples:reset`).
 */
async function prepareDevSandbox(context) {
    if (!enabled) {
        return;
    }
    const sshSrc = path.join(context.extensionPath, "examples", "ssh-config.example");
    const foldersSrc = path.join(context.extensionPath, "examples", "ssh-folders.example.json");
    const reset = process.env[RESET_ENV_NAME] === "1";
    await fsPromises.mkdir(sandboxRoot, { recursive: true });
    await copyIfMissingOrReset(sshSrc, sshConfigPath, reset);
    await copyIfMissingOrReset(foldersSrc, foldersConfigPath, reset);
}
//# sourceMappingURL=devMode.js.map