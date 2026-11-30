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
exports.initRecentAccess = initRecentAccess;
exports.listRecentAccess = listRecentAccess;
exports.recordAccess = recordAccess;
exports.removeAccess = removeAccess;
exports.formatRelativeAccess = formatRelativeAccess;
const vscode = __importStar(require("vscode"));
const foldersConfig_1 = require("./foldersConfig");
const STATE_KEY = "recentAccess";
let memento;
let onChange;
let memoryOnly = false;
let memoryItems = [];
function initRecentAccess(state, listener, memoryOnlyMode = false) {
    memoryOnly = memoryOnlyMode;
    memoryItems = [];
    memento = memoryOnlyMode ? undefined : state;
    onChange = listener;
}
function accessKey(entry) {
    const scope = entry.local ? "local" : "ssh";
    if (entry.kind === "folder" && entry.path) {
        return `${scope}:folder:${entry.alias.toLowerCase()}:${entry.path}`;
    }
    return `${scope}:host:${entry.alias.toLowerCase()}`;
}
function isRecentAccess(value) {
    if (!value || typeof value !== "object") {
        return false;
    }
    const entry = value;
    if (entry.kind !== "host" && entry.kind !== "folder") {
        return false;
    }
    if (typeof entry.alias !== "string" || !entry.alias.trim()) {
        return false;
    }
    if (typeof entry.at !== "number" || !Number.isFinite(entry.at)) {
        return false;
    }
    if (entry.kind === "folder" && typeof entry.path !== "string") {
        return false;
    }
    if (entry.local !== undefined && typeof entry.local !== "boolean") {
        return false;
    }
    return true;
}
function storedAccess() {
    const raw = memoryOnly
        ? memoryItems
        : (memento?.get(STATE_KEY) ?? []);
    if (!Array.isArray(raw)) {
        return [];
    }
    return raw
        .filter(isRecentAccess)
        .sort((a, b) => b.at - a.at)
        .filter((entry, index, list) => {
        const key = accessKey(entry);
        return list.findIndex((item) => accessKey(item) === key) === index;
    })
        .slice(0, foldersConfig_1.MAX_RECENT_LIMIT);
}
function listRecentAccess(limit = foldersConfig_1.MAX_RECENT_LIMIT) {
    const cap = Math.min(foldersConfig_1.MAX_RECENT_LIMIT, Math.max(1, Math.round(limit)));
    return storedAccess().slice(0, cap);
}
async function recordAccess(entry) {
    if (entry.kind === "folder" && !entry.path) {
        return;
    }
    const next = [
        {
            kind: entry.kind,
            alias: entry.alias,
            ...(entry.path ? { path: entry.path } : {}),
            ...(entry.local ? { local: true } : {}),
            at: Date.now(),
        },
        ...storedAccess().filter((item) => accessKey(item) !== accessKey(entry)),
    ].slice(0, foldersConfig_1.MAX_RECENT_LIMIT);
    await persistAccess(next);
}
async function persistAccess(next) {
    if (memoryOnly) {
        memoryItems = next;
    }
    else {
        await memento?.update(STATE_KEY, next);
    }
    onChange?.();
}
async function removeAccess(entry) {
    const next = storedAccess().filter((item) => accessKey(item) !== accessKey(entry));
    await persistAccess(next);
}
function formatRelativeAccess(at, now = Date.now()) {
    const diff = Math.max(0, now - at);
    const minutes = Math.floor(diff / 60_000);
    if (minutes < 1) {
        return vscode.l10n.t("just now");
    }
    if (minutes < 60) {
        return vscode.l10n.t("{0} min ago", minutes);
    }
    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
        return vscode.l10n.t("{0} h ago", hours);
    }
    const days = Math.floor(hours / 24);
    if (days === 1) {
        return vscode.l10n.t("yesterday");
    }
    if (days < 7) {
        return vscode.l10n.t("{0} d ago", days);
    }
    return new Date(at).toLocaleDateString(vscode.env.language, {
        day: "numeric",
        month: "short",
    });
}
//# sourceMappingURL=recentAccess.js.map