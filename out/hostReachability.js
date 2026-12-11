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
exports.icmpPingTarget = icmpPingTarget;
exports.pingTargetForSshAlias = pingTargetForSshAlias;
exports.ensureHostReachableByPing = ensureHostReachableByPing;
const child_process_1 = require("child_process");
const util_1 = require("util");
const vscode = __importStar(require("vscode"));
const sshConfig_1 = require("./sshConfig");
const execFileAsync = (0, util_1.promisify)(child_process_1.execFile);
/** Une sonde ICMP rapide (quelques secondes max). */
async function icmpPingTarget(target) {
    const host = target.trim();
    if (!host) {
        return false;
    }
    const pingArgs = process.platform === "win32"
        ? ["-n", "1", "-w", "2000", host]
        : process.platform === "darwin"
            ? ["-c", "1", "-t", "2", host]
            : ["-c", "1", "-W", "2", host];
    try {
        await execFileAsync("ping", pingArgs, { timeout: 4000 });
        return true;
    }
    catch {
        return false;
    }
}
async function pingTargetForSshAlias(alias) {
    return (0, sshConfig_1.sshHostNameForHost)(alias);
}
/** Ping avant sondes SSH ou warmup ; message d'erreur et false si pas de réponse. */
async function ensureHostReachableByPing(alias) {
    const target = await pingTargetForSshAlias(alias);
    if (await icmpPingTarget(target)) {
        return true;
    }
    void vscode.window.showErrorMessage(vscode.l10n.t('Host "{0}" is unreachable (no ping response from {1}).', alias, target));
    return false;
}
//# sourceMappingURL=hostReachability.js.map