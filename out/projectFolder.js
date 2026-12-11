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
exports.shellSingleQuote = shellSingleQuote;
exports.sshCapture = sshCapture;
exports.sshConnectProbe = sshConnectProbe;
exports.remoteDirExists = remoteDirExists;
exports.createRemoteLeafDirectory = createRemoteLeafDirectory;
exports.localDirExists = localDirExists;
exports.createLocalLeafDirectory = createLocalLeafDirectory;
exports.confirmAndCreateProjectFolder = confirmAndCreateProjectFolder;
const child_process_1 = require("child_process");
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const util_1 = require("util");
const vscode = __importStar(require("vscode"));
const foldersConfig_1 = require("./foldersConfig");
const hostReachability_1 = require("./hostReachability");
const execFileAsync = (0, util_1.promisify)(child_process_1.execFile);
/** Échappe une chaîne pour un argument shell simple-quoted. */
function shellSingleQuote(value) {
    return `'${value.replace(/'/g, `'\\''`)}'`;
}
/** Exécute une commande SSH et renvoie la sortie standard. */
async function sshCapture(alias, remoteCommand) {
    try {
        const { stdout, stderr } = await execFileAsync("ssh", [
            "-o",
            "BatchMode=yes",
            "-o",
            "ConnectTimeout=15",
            "-o",
            "ControlMaster=no",
            "-o",
            "ControlPath=none",
            alias,
            remoteCommand,
        ], { encoding: "utf8", timeout: 30_000, maxBuffer: 4 * 1024 * 1024 });
        return {
            code: 0,
            stdout: typeof stdout === "string" ? stdout : "",
            stderr: typeof stderr === "string" ? stderr : "",
        };
    }
    catch (error) {
        const err = error;
        if (err.code === "ENOENT") {
            throw new Error(vscode.l10n.t("SSH client not found. Install OpenSSH to create remote folders."));
        }
        const stderr = typeof err.stderr === "string" ? err.stderr.trim() : "";
        const stdout = typeof err.stdout === "string" ? err.stdout : "";
        if (typeof err.status === "number") {
            return { code: err.status, stdout, stderr };
        }
        if (typeof err.code === "number") {
            return { code: err.code, stdout, stderr };
        }
        throw error;
    }
}
/** Sonde SSH légère (poste local) ; ne participe pas au multiplex Remote-SSH. */
async function sshConnectProbe(alias, remoteCommand) {
    try {
        // Une seule chaîne distante : OpenSSH joint les argv avec des espaces,
        // donc `sh -c mkdir -p '…'` ferait tourner mkdir sans opérande.
        // ControlMaster=no : évite le conflit avec le multiplex Cursor Remote-SSH
        // (extension `ui` = ssh toujours depuis la machine locale).
        await execFileAsync("ssh", [
            "-o",
            "BatchMode=yes",
            "-o",
            "ConnectTimeout=15",
            "-o",
            "ControlMaster=no",
            "-o",
            "ControlPath=none",
            alias,
            remoteCommand,
        ], { encoding: "utf8", timeout: 30_000 });
        return { code: 0, stderr: "" };
    }
    catch (error) {
        const err = error;
        if (err.code === "ENOENT") {
            throw new Error(vscode.l10n.t("SSH client not found. Install OpenSSH to create remote folders."));
        }
        const stderr = typeof err.stderr === "string" ? err.stderr.trim() : "";
        if (typeof err.status === "number") {
            return { code: err.status, stderr };
        }
        if (typeof err.code === "number") {
            return { code: err.code, stderr };
        }
        throw error;
    }
}
async function remoteDirExists(alias, remotePath) {
    const code = (await sshConnectProbe(alias, `test -d ${shellSingleQuote(remotePath)}`)).code;
    return code === 0;
}
/**
 * Crée le dossier distant (et les parents manquants via `mkdir -p`).
 */
async function createRemoteLeafDirectory(alias, remotePath) {
    const normalized = remotePath.replace(/\/+$/, "") || "/";
    if (normalized === "/") {
        throw new Error(vscode.l10n.t("Cannot create the filesystem root."));
    }
    const probe = await sshConnectProbe(alias, "true");
    if (probe.code !== 0) {
        throw new Error(vscode.l10n.t("Cannot reach host {0} via SSH.{1}", alias, probe.stderr ? ` ${probe.stderr}` : ""));
    }
    const created = await sshConnectProbe(alias, `mkdir -p ${shellSingleQuote(normalized)}`);
    if (created.code !== 0) {
        throw new Error(vscode.l10n.t("Could not create folder {0} on {1}.{2}", normalized, alias, created.stderr ? ` ${created.stderr}` : ""));
    }
    const verified = await sshConnectProbe(alias, `test -d ${shellSingleQuote(normalized)}`);
    if (verified.code !== 0) {
        throw new Error(vscode.l10n.t("Could not create folder {0} on {1}.{2}", normalized, alias, verified.stderr ? ` ${verified.stderr}` : ""));
    }
}
async function localDirExists(localPath) {
    try {
        const stat = await fs.stat((0, foldersConfig_1.expandLocalPath)(localPath));
        return stat.isDirectory();
    }
    catch {
        return false;
    }
}
/**
 * Crée le dossier local (et les parents manquants).
 */
async function createLocalLeafDirectory(localPath) {
    const absolute = (0, foldersConfig_1.expandLocalPath)(localPath);
    const parent = path.dirname(absolute);
    if (parent === absolute) {
        throw new Error(vscode.l10n.t("Cannot create the filesystem root."));
    }
    try {
        await fs.mkdir(absolute, { recursive: true });
    }
    catch (error) {
        const err = error;
        if (err.code === "EEXIST") {
            return;
        }
        throw new Error(vscode.l10n.t("Could not create folder {0}: {1}", absolute, err.message || String(error)));
    }
}
/**
 * Si le dossier n'existe pas : demande confirmation, crée le chemin
 * (parents inclus), puis l'appelant ajoute l'entrée au JSON.
 * Retourne false si annulé / échec.
 */
async function confirmAndCreateProjectFolder(options) {
    const { alias, folderPath, local } = options;
    if (!local) {
        if (!(await (0, hostReachability_1.ensureHostReachableByPing)(alias))) {
            return false;
        }
        const probe = await sshConnectProbe(alias, "true");
        if (probe.code !== 0) {
            void vscode.window.showErrorMessage(vscode.l10n.t("Cannot reach host {0} via SSH.{1}", alias, probe.stderr ? ` ${probe.stderr}` : ""));
            return false;
        }
    }
    const exists = local
        ? await localDirExists(folderPath)
        : await remoteDirExists(alias, folderPath);
    if (exists) {
        return true;
    }
    const name = local
        ? path.basename((0, foldersConfig_1.expandLocalPath)(folderPath))
        : path.posix.basename(folderPath);
    const createLabel = vscode.l10n.t("Create");
    const choice = await vscode.window.showWarningMessage(vscode.l10n.t('Folder "{0}" does not exist on {1}. Create it (including any missing parent folders)?', name, alias), { modal: true }, createLabel);
    if (choice !== createLabel) {
        return false;
    }
    try {
        if (local) {
            await createLocalLeafDirectory(folderPath);
        }
        else {
            await createRemoteLeafDirectory(alias, folderPath);
        }
        void vscode.window.showInformationMessage(vscode.l10n.t('Folder "{0}" created on {1}.', name, alias));
        return true;
    }
    catch (error) {
        void vscode.window.showErrorMessage(error.message);
        return false;
    }
}
//# sourceMappingURL=projectFolder.js.map