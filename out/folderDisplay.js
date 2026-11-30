"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.titleCaseName = titleCaseName;
exports.displayFolderName = displayFolderName;
exports.compareText = compareText;
exports.sortHostAliases = sortHostAliases;
exports.sortFolderEntries = sortFolderEntries;
exports.nestArchiveFolderEntries = nestArchiveFolderEntries;
exports.buildAzFolderTree = buildAzFolderTree;
const foldersConfig_1 = require("./foldersConfig");
const COMPARE = { sensitivity: "base", numeric: true };
function titleCaseName(value) {
    const lower = value.toLocaleLowerCase("fr");
    let result = "";
    for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        const prev = i === 0 ? "" : lower[i - 1];
        if (i === 0 || prev === " " || prev === "-") {
            result += ch.toLocaleUpperCase("fr");
        }
        else {
            result += ch;
        }
    }
    return result;
}
function displayFolderName(entry) {
    return titleCaseName((0, foldersConfig_1.folderLabel)(entry));
}
function groupStem(label) {
    const trimmed = label.trim();
    const match = trimmed.match(/^[\p{L}\p{N}]+/u);
    return (match ? match[0] : trimmed).toLocaleLowerCase("fr");
}
function longestCommonPrefix(values) {
    if (values.length === 0) {
        return "";
    }
    const lower = values.map((value) => value.toLocaleLowerCase("fr"));
    let prefix = lower[0];
    for (const value of lower.slice(1)) {
        let index = 0;
        while (index < prefix.length &&
            index < value.length &&
            prefix[index] === value[index]) {
            index += 1;
        }
        prefix = prefix.slice(0, index);
    }
    return prefix.replace(/[-_\s]+$/u, "");
}
function compareText(a, b) {
    return a.localeCompare(b, "fr", COMPARE);
}
function sortHostAliases(aliases) {
    return [...aliases].sort(compareText);
}
function compareByArchive(aPath, bPath, data) {
    const aArch = (0, foldersConfig_1.isArchiveFolderPath)(aPath, data);
    const bArch = (0, foldersConfig_1.isArchiveFolderPath)(bPath, data);
    if (aArch !== bArch) {
        return aArch ? 1 : -1;
    }
    return 0;
}
function compareByFavorite(a, b) {
    const aFav = (0, foldersConfig_1.isFavoriteFolder)(a);
    const bFav = (0, foldersConfig_1.isFavoriteFolder)(b);
    if (aFav !== bFav) {
        return aFav ? -1 : 1;
    }
    return 0;
}
function compareByLastFolder(aLabel, bLabel, data) {
    const aRank = (0, foldersConfig_1.lastFolderRank)(aLabel, data);
    const bRank = (0, foldersConfig_1.lastFolderRank)(bLabel, data);
    const aLast = aRank >= 0;
    const bLast = bRank >= 0;
    if (aLast !== bLast) {
        return aLast ? 1 : -1;
    }
    if (aLast && bLast && aRank !== bRank) {
        return aRank - bRank;
    }
    return 0;
}
function sortFolderEntries(entries, options = {}) {
    const alphabetical = options.alphabetical !== false;
    const data = options.data;
    return [...entries].sort((a, b) => {
        const byArch = compareByArchive(a.path, b.path, data);
        if (byArch !== 0) {
            return byArch;
        }
        const byFav = compareByFavorite(a, b);
        if (byFav !== 0) {
            return byFav;
        }
        const byLast = compareByLastFolder((0, foldersConfig_1.folderLabel)(a), (0, foldersConfig_1.folderLabel)(b), data);
        if (byLast !== 0) {
            return byLast;
        }
        if (!alphabetical) {
            return 0;
        }
        const byName = compareText(displayFolderName(a), displayFolderName(b));
        if (byName !== 0) {
            return byName;
        }
        return a.path.localeCompare(b.path);
    });
}
function normalizeTreePath(folderPath) {
    return folderPath.replace(/\\/g, "/").replace(/\/+$/, "") || "/";
}
/**
 * Regroupe sous un parent enregistré les dossiers archive dont le chemin est
 * un enfant direct (ex. `_old` dépliable → `legacy-api`). Les autres entrées
 * restent à la racine (liste plate).
 */
function nestArchiveFolderEntries(entries, options = {}) {
    const data = options.data;
    const byPath = new Map();
    for (const entry of entries) {
        byPath.set(normalizeTreePath(entry.path), entry);
    }
    const childIds = new Set();
    const childrenOf = new Map();
    for (const entry of entries) {
        if (!(0, foldersConfig_1.isArchiveFolderPath)(entry.path, data)) {
            continue;
        }
        const childKey = normalizeTreePath(entry.path);
        const parentKey = childKey.includes("/")
            ? childKey.slice(0, childKey.lastIndexOf("/"))
            : "";
        if (!parentKey || !byPath.has(parentKey)) {
            continue;
        }
        const list = childrenOf.get(parentKey) ?? [];
        list.push(entry);
        childrenOf.set(parentKey, list);
        childIds.add(childKey);
    }
    const roots = entries.filter((entry) => !childIds.has(normalizeTreePath(entry.path)));
    const sortOpts = {
        alphabetical: options.alphabetical,
        data,
    };
    return sortFolderEntries(roots, sortOpts).map((entry) => {
        const key = normalizeTreePath(entry.path);
        const nested = childrenOf.get(key) ?? [];
        return {
            entry,
            children: sortFolderEntries(nested, sortOpts).map((child) => ({
                entry: child,
                children: [],
            })),
        };
    });
}
function compareRefs(a, b, data) {
    const byArch = compareByArchive(a.entry.path, b.entry.path, data);
    if (byArch !== 0) {
        return byArch;
    }
    const byFav = compareByFavorite(a.entry, b.entry);
    if (byFav !== 0) {
        return byFav;
    }
    const byLast = compareByLastFolder((0, foldersConfig_1.folderLabel)(a.entry), (0, foldersConfig_1.folderLabel)(b.entry), data);
    if (byLast !== 0) {
        return byLast;
    }
    const byName = compareText(displayFolderName(a.entry), displayFolderName(b.entry));
    if (byName !== 0) {
        return byName;
    }
    const byHost = compareText(a.alias, b.alias);
    if (byHost !== 0) {
        return byHost;
    }
    return a.entry.path.localeCompare(b.entry.path);
}
function nodeLastFolderRank(node, data) {
    if (node.kind === "leaf") {
        return (0, foldersConfig_1.lastFolderRank)((0, foldersConfig_1.folderLabel)(node.item.entry), data);
    }
    return (0, foldersConfig_1.lastFolderRank)(node.name, data);
}
function sortAzNodes(nodes, options) {
    const { sort, data } = options;
    if (sort) {
        nodes.sort((a, b) => {
            const aRank = nodeLastFolderRank(a, data);
            const bRank = nodeLastFolderRank(b, data);
            const aLast = aRank >= 0;
            const bLast = bRank >= 0;
            if (aLast !== bLast) {
                return aLast ? 1 : -1;
            }
            if (aLast && bLast && aRank !== bRank) {
                return aRank - bRank;
            }
            return compareText(a.name, b.name);
        });
        return;
    }
    if (data) {
        nodes.sort((a, b) => {
            const aRank = nodeLastFolderRank(a, data);
            const bRank = nodeLastFolderRank(b, data);
            const aLast = aRank >= 0;
            const bLast = bRank >= 0;
            if (aLast !== bLast) {
                return aLast ? 1 : -1;
            }
            if (aLast && bLast && aRank !== bRank) {
                return aRank - bRank;
            }
            return 0;
        });
    }
}
function buildAzFolderTreePartition(items, options) {
    const { sort, group, data } = options;
    if (!group) {
        const leaves = items.map((item) => ({
            kind: "leaf",
            name: displayFolderName(item.entry),
            item,
        }));
        if (sort) {
            leaves.sort((a, b) => compareRefs(a.item, b.item, data));
        }
        else if (data) {
            leaves.sort((a, b) => compareByLastFolder((0, foldersConfig_1.folderLabel)(a.item.entry), (0, foldersConfig_1.folderLabel)(b.item.entry), data));
        }
        return leaves;
    }
    const buckets = new Map();
    for (const item of items) {
        const stem = groupStem((0, foldersConfig_1.folderLabel)(item.entry));
        const list = buckets.get(stem) ?? [];
        list.push(item);
        buckets.set(stem, list);
    }
    const nodes = [];
    for (const [stem, list] of buckets) {
        if (sort) {
            list.sort((a, b) => compareRefs(a, b, data));
        }
        if (list.length === 1) {
            const item = list[0];
            nodes.push({
                kind: "leaf",
                name: displayFolderName(item.entry),
                item,
            });
            continue;
        }
        const prefix = longestCommonPrefix(list.map((item) => (0, foldersConfig_1.folderLabel)(item.entry)));
        nodes.push({
            kind: "group",
            name: titleCaseName(prefix || stem),
            stem,
            items: list,
        });
    }
    sortAzNodes(nodes, { sort, data });
    return nodes;
}
/**
 * Arbre A-Z : les archives (parent dans ArchiveParents) sont regroupées
 * séparément et placées après les dossiers actifs.
 */
function buildAzFolderTree(items, options = {}) {
    const sort = options.sort !== false;
    const group = options.group !== false;
    const data = options.data;
    const regular = [];
    const archived = [];
    for (const item of items) {
        if ((0, foldersConfig_1.isArchiveFolderPath)(item.entry.path, data)) {
            archived.push(item);
        }
        else {
            regular.push(item);
        }
    }
    const partitionOpts = { sort, group, data };
    return [
        ...buildAzFolderTreePartition(regular, partitionOpts),
        ...buildAzFolderTreePartition(archived, partitionOpts),
    ];
}
//# sourceMappingURL=folderDisplay.js.map