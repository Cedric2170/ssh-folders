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
exports.runConnectWarmupIfNeeded = runConnectWarmupIfNeeded;
const vscode = __importStar(require("vscode"));
const foldersConfig_1 = require("./foldersConfig");
const hostReachability_1 = require("./hostReachability");
const projectFolder_1 = require("./projectFolder");
function delay(ms) {
    if (ms <= 0) {
        return Promise.resolve();
    }
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
 * Exécute des sondes SSH locales avant Remote-SSH lorsque le routage (VPN, bastion…)
 * exige souvent une première tentative « à vide ».
 */
async function runConnectWarmupIfNeeded(alias, data) {
    if (!(0, foldersConfig_1.connectWarmupEnabled)(data, alias)) {
        return true;
    }
    if (!(await (0, hostReachability_1.ensureHostReachableByPing)(alias))) {
        return false;
    }
    const { attempts, delayMs } = (0, foldersConfig_1.connectWarmupOptions)(data);
    const title = vscode.l10n.t("Warming up SSH route for {0}…", alias);
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title,
        cancellable: false,
    }, async (progress) => {
        for (let i = 0; i < attempts; i++) {
            progress.report({
                message: vscode.l10n.t("Attempt {0} of {1}", i + 1, attempts),
            });
            await (0, projectFolder_1.sshConnectProbe)(alias, "true");
            if (i < attempts - 1) {
                await delay(delayMs);
            }
        }
    });
    return true;
}
//# sourceMappingURL=connectWarmup.js.map