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
exports.themeColorForPalette = themeColorForPalette;
exports.resolveHostIconPalette = resolveHostIconPalette;
exports.resolveFolderIconPalette = resolveFolderIconPalette;
const vscode = __importStar(require("vscode"));
const foldersConfig_1 = require("./foldersConfig");
const PALETTE_THEME_COLOR_IDS = {
    green: "charts.green",
    blue: "charts.blue",
    orange: "charts.orange",
    red: "charts.red",
    purple: "charts.purple",
    yellow: "charts.yellow",
    cyan: "terminal.ansiCyan",
    teal: "terminal.ansiBrightCyan",
    magenta: "terminal.ansiMagenta",
    pink: "terminal.ansiBrightMagenta",
    brown: "terminal.ansiBrightBlack",
    grey: "disabledForeground",
    lime: "terminal.ansiBrightGreen",
    indigo: "terminal.ansiBlue",
    gold: "terminal.ansiBrightYellow",
    coral: "terminal.ansiBrightRed",
    olive: "terminal.ansiGreen",
    navy: "terminal.ansiBlue",
    rose: "terminal.ansiRed",
    amber: "terminal.ansiYellow",
};
function themeColorForPalette(name) {
    return new vscode.ThemeColor(PALETTE_THEME_COLOR_IDS[name]);
}
function pathPatternMatches(pattern, folderPath) {
    const trimmed = pattern.trim();
    if (!trimmed) {
        return false;
    }
    const normalized = folderPath.includes("~")
        ? (0, foldersConfig_1.expandLocalPath)(folderPath)
        : folderPath;
    if (!/[*?]/.test(trimmed)) {
        return normalized.localeCompare(trimmed, undefined, {
            sensitivity: "accent",
        }) === 0;
    }
    const escaped = trimmed
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".");
    return new RegExp(`^${escaped}$`, "i").test(normalized);
}
function filterHasMatcher(filter) {
    return (filter.name !== undefined ||
        filter.label !== undefined ||
        filter.path !== undefined ||
        filter.favorite === true ||
        filter.archive === true);
}
function iconColorFilters(data) {
    const list = data?.defaults?.IconColorFilters;
    return Array.isArray(list) ? list : [];
}
function hostIconColorValue(value) {
    if (typeof value !== "string") {
        return undefined;
    }
    return (0, foldersConfig_1.parseIconPaletteColor)(value) ?? undefined;
}
/** Une passe, ordre des clés dans le JSON : premier motif qui matche (exact si pas de `*` / `?`). */
function explicitHostIconColor(alias, data) {
    const map = data?.defaults?.HostIconColors;
    if (!map || typeof map !== "object") {
        return undefined;
    }
    for (const [key, value] of Object.entries(map)) {
        if (!(0, foldersConfig_1.hostPatternMatches)(key, alias)) {
            continue;
        }
        const color = hostIconColorValue(value);
        if (color) {
            return color;
        }
    }
    return undefined;
}
function explicitFolderIconColor(entry) {
    return entry.color;
}
function filterMatchesHost(filter, alias, data) {
    if (filter.scope !== "host" || !filterHasMatcher(filter)) {
        return false;
    }
    if (filter.archive === true || filter.path || filter.label) {
        return false;
    }
    if (filter.favorite === true && !(0, foldersConfig_1.isFavoriteHost)(alias, data)) {
        return false;
    }
    if (filter.name && !(0, foldersConfig_1.hostPatternMatches)(filter.name, alias)) {
        return false;
    }
    return true;
}
function filterMatchesFolder(filter, alias, entry, data) {
    if (filter.scope !== "folder" || !filterHasMatcher(filter)) {
        return false;
    }
    if (filter.favorite === true && !(0, foldersConfig_1.isFavoriteFolder)(entry)) {
        return false;
    }
    if (filter.archive === true &&
        !(0, foldersConfig_1.isArchiveFolderPath)(entry.path, data)) {
        return false;
    }
    if (filter.name && !(0, foldersConfig_1.hostPatternMatches)(filter.name, alias)) {
        return false;
    }
    if (filter.label) {
        const entryLabel = entry.label?.trim();
        if (!entryLabel || !(0, foldersConfig_1.hostPatternMatches)(filter.label, entryLabel)) {
            return false;
        }
    }
    if (filter.path && !pathPatternMatches(filter.path, entry.path)) {
        return false;
    }
    return true;
}
function resolveHostIconPalette(alias, data) {
    if ((0, foldersConfig_1.isFavoriteHost)(alias, data)) {
        const favoriteColor = (0, foldersConfig_1.favoriteHostIconColorOf)(data);
        if (favoriteColor) {
            return favoriteColor;
        }
    }
    const explicit = explicitHostIconColor(alias, data);
    if (explicit) {
        return explicit;
    }
    for (const filter of iconColorFilters(data)) {
        if (filterMatchesHost(filter, alias, data)) {
            return filter.color;
        }
    }
    return undefined;
}
function resolveFolderIconPalette(alias, entry, data) {
    const explicit = explicitFolderIconColor(entry);
    if (explicit) {
        return explicit;
    }
    for (const filter of iconColorFilters(data)) {
        if (filterMatchesFolder(filter, alias, entry, data)) {
            return filter.color;
        }
    }
    return undefined;
}
//# sourceMappingURL=iconColors.js.map