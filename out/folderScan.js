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
exports.scanChildNames = scanChildNames;
exports.remoteChildPath = remoteChildPath;
exports.localChildPath = localChildPath;
exports.sameScanPath = sameScanPath;
exports.namesFromFindOutput = namesFromFindOutput;
exports.remoteListCommand = remoteListCommand;
const path = __importStar(require("path"));
const foldersConfig_1 = require("./foldersConfig");
/** Sous-dossiers immédiats à proposer : noms cachés exclus, archives incluses telles quelles. */
function scanChildNames(names) {
    const seen = new Set();
    const out = [];
    for (const raw of names) {
        const name = raw.trim();
        if (!name || name === "." || name === ".." || name.startsWith(".")) {
            continue;
        }
        if (name.includes("/") || name.includes("\\")) {
            continue;
        }
        const key = name.toLowerCase();
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        out.push(name);
    }
    return out.sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base", numeric: true }));
}
function remoteChildPath(parent, name) {
    const root = parent.replace(/\/+$/, "") || "";
    return `${root}/${name}`;
}
function localChildPath(parent, name) {
    const joined = path.join((0, foldersConfig_1.expandLocalPath)(parent), name);
    if (parent.trim() === "~" || parent.trim().startsWith("~/")) {
        return (0, foldersConfig_1.toTildePath)(joined);
    }
    return joined;
}
function sameScanPath(a, b, local) {
    if (local) {
        return (0, foldersConfig_1.expandLocalPath)(a) === (0, foldersConfig_1.expandLocalPath)(b);
    }
    const norm = (value) => value.replace(/\/+$/, "") || "/";
    return norm(a) === norm(b);
}
/** Noms extraits de la sortie `find … -type d`. */
function namesFromFindOutput(parent, stdout) {
    const root = parent.replace(/\/+$/, "");
    const names = [];
    for (const line of stdout.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) {
            continue;
        }
        const normalized = trimmed.replace(/\/+$/, "");
        if (normalized === root) {
            continue;
        }
        const prefix = `${root}/`;
        const name = normalized.startsWith(prefix)
            ? normalized.slice(prefix.length)
            : path.posix.basename(normalized);
        if (!name.includes("/")) {
            names.push(name);
        }
    }
    return scanChildNames(names);
}
function remoteListCommand(remotePath, quote) {
    return `find ${quote(remotePath)} -mindepth 1 -maxdepth 1 -type d -print`;
}
//# sourceMappingURL=folderScan.js.map