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
exports.isHostInOpenWindow = isHostInOpenWindow;
exports.isFolderInOpenWindow = isFolderInOpenWindow;
exports.openRemotePathForHost = openRemotePathForHost;
exports.watchOpenWindows = watchOpenWindows;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const sshConfig_1 = require("./sshConfig");
let sessions = [];
let watchTimer;
function isHostInOpenWindow(alias) {
    return sessions.some((item) => (0, sshConfig_1.sameHost)(item.host, alias));
}
function isFolderInOpenWindow(alias, folderPath) {
    return sessions.some((item) => item.path !== undefined &&
        (0, sshConfig_1.sameHost)(item.host, alias) &&
        (0, sshConfig_1.sameRemotePath)(item.path, folderPath));
}
/**
 * Chemin distant ouvert pour cet alias (fenêtre suivie), du plus récent au plus ancien.
 * Sans chemin de dossier (hôte seul), retourne undefined.
 */
function openRemotePathForHost(alias) {
    for (let i = sessions.length - 1; i >= 0; i--) {
        const item = sessions[i];
        if (item.path !== undefined && (0, sshConfig_1.sameHost)(item.host, alias)) {
            return item.path;
        }
    }
    return undefined;
}
function storageFile(context) {
    return path.join(context.globalStorageUri.fsPath, "..", "storage.json");
}
function sessionFromUri(value) {
    let uri;
    try {
        uri = vscode.Uri.parse(value);
    }
    catch {
        return undefined;
    }
    if (uri.scheme !== "vscode-remote") {
        return undefined;
    }
    const host = (0, sshConfig_1.hostFromRemoteAuthority)(uri.authority);
    if (!host) {
        return undefined;
    }
    if (!uri.path || uri.path === "/") {
        return { host };
    }
    return { host, path: uri.path };
}
function parseSessions(data) {
    if (!data || typeof data !== "object") {
        return [];
    }
    const state = data.windowsState;
    const windows = [...(state?.openedWindows ?? [])];
    if (state?.lastActiveWindow) {
        windows.push(state.lastActiveWindow);
    }
    const found = [];
    const seen = new Set();
    for (const win of windows) {
        if (!win || typeof win !== "object") {
            continue;
        }
        const rec = win;
        const candidates = [];
        if (typeof rec.folder === "string") {
            const session = sessionFromUri(rec.folder);
            if (session) {
                candidates.push(session);
            }
        }
        if (typeof rec.remoteAuthority === "string") {
            const host = (0, sshConfig_1.hostFromRemoteAuthority)(rec.remoteAuthority);
            if (host) {
                candidates.push({ host });
            }
        }
        for (const session of candidates) {
            const key = `${session.host.toLowerCase()}\0${session.path ?? ""}`;
            if (seen.has(key)) {
                continue;
            }
            seen.add(key);
            found.push(session);
        }
    }
    return found;
}
function readSessions(filePath) {
    let raw;
    try {
        raw = fs.readFileSync(filePath, "utf8");
    }
    catch {
        return [];
    }
    try {
        return parseSessions(JSON.parse(raw));
    }
    catch {
        return undefined;
    }
}
function sessionHosts(items) {
    const hosts = [];
    for (const item of items) {
        if (!hosts.some((host) => (0, sshConfig_1.sameHost)(host, item.host))) {
            hosts.push(item.host);
        }
    }
    return hosts;
}
function sameSessions(a, b) {
    if (a.length !== b.length) {
        return false;
    }
    const keys = (items) => items
        .map((item) => `${item.host.toLowerCase()}\0${item.path ?? ""}`)
        .sort();
    const left = keys(a);
    const right = keys(b);
    return left.every((key, index) => key === right[index]);
}
/** Suit les fenêtres distantes déjà ouvertes, pour les colorier depuis la fenêtre locale. */
function watchOpenWindows(context, onChange, onHostsChanged) {
    const filePath = storageFile(context);
    let primed = false;
    const reload = () => {
        const next = readSessions(filePath);
        if (!next) {
            return;
        }
        if (!primed) {
            primed = true;
            sessions = next;
            onChange();
            return;
        }
        if (sameSessions(sessions, next)) {
            return;
        }
        const prevHosts = sessionHosts(sessions);
        const nextHosts = sessionHosts(next);
        sessions = next;
        const connected = nextHosts.filter((host) => !prevHosts.some((prev) => (0, sshConfig_1.sameHost)(prev, host)));
        const disconnected = prevHosts.filter((host) => !nextHosts.some((nextHost) => (0, sshConfig_1.sameHost)(nextHost, host)));
        if (onHostsChanged && (connected.length > 0 || disconnected.length > 0)) {
            onHostsChanged(connected, disconnected);
        }
        onChange();
    };
    reload();
    let watcher;
    try {
        watcher = fs.watch(path.dirname(filePath), (_event, filename) => {
            if (filename !== "storage.json") {
                return;
            }
            if (watchTimer) {
                clearTimeout(watchTimer);
            }
            watchTimer = setTimeout(reload, 200);
        });
    }
    catch {
        watcher = undefined;
    }
    const timer = setInterval(reload, 3000);
    return new vscode.Disposable(() => {
        watcher?.close();
        clearInterval(timer);
        if (watchTimer) {
            clearTimeout(watchTimer);
        }
    });
}
//# sourceMappingURL=openWindows.js.map