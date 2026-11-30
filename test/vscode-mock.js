"use strict";

/** Mock minimal de l'API vscode pour les tests Node. */
const configStore = new Map();

function getConfiguration(section) {
  return {
    get(key, defaultValue) {
      const full = section ? `${section}.${key}` : key;
      if (configStore.has(full)) {
        return configStore.get(full);
      }
      if (configStore.has(key)) {
        return configStore.get(key);
      }
      return defaultValue;
    },
  };
}

function l10nT(message, ...args) {
  return String(message).replace(/\{(\d+)\}/g, (_, index) => {
    const value = args[Number(index)];
    return value === undefined || value === null ? "" : String(value);
  });
}

function createUri(parts) {
  const uri = {
    scheme: parts.scheme,
    authority: parts.authority ?? "",
    path: parts.path ?? "",
    fsPath: parts.fsPath ?? parts.path ?? "",
    with(change) {
      return createUri({
        scheme: change.scheme ?? uri.scheme,
        authority: change.authority ?? uri.authority,
        path: change.path ?? uri.path,
        fsPath: change.fsPath ?? change.path ?? uri.fsPath,
      });
    },
  };
  return uri;
}

class ThemeColor {
  constructor(id) {
    this.id = id;
  }
}

class ThemeIcon {
  constructor(id) {
    this.id = id;
  }
}

class Disposable {
  constructor(callOnDispose) {
    this._callOnDispose = callOnDispose;
  }
  dispose() {
    if (this._callOnDispose) {
      this._callOnDispose();
      this._callOnDispose = undefined;
    }
  }
}

class TreeItem {
  constructor(label, collapsibleState) {
    this.label = label;
    this.collapsibleState = collapsibleState;
    this.id = undefined;
    this.iconPath = undefined;
    this.contextValue = undefined;
    this.description = undefined;
    this.tooltip = undefined;
    this.resourceUri = undefined;
  }
}

class EventEmitter {
  constructor() {
    this._listeners = new Set();
  }
  get event() {
    const listeners = this._listeners;
    return (listener) => {
      listeners.add(listener);
      return new Disposable(() => listeners.delete(listener));
    };
  }
  fire(value) {
    for (const listener of this._listeners) {
      listener(value);
    }
  }
  dispose() {
    this._listeners.clear();
  }
}

const ProgressLocation = {
  Notification: 15,
};

module.exports = {
  ExtensionMode: {
    Production: 1,
    Development: 2,
    Test: 3,
  },
  FileType: {
    Unknown: 0,
    File: 1,
    Directory: 2,
    SymbolicLink: 64,
  },
  Uri: {
    file(fsPath) {
      return createUri({ scheme: "file", path: fsPath, fsPath });
    },
    from(components) {
      return createUri(components);
    },
    parse(value) {
      const match = /^([^:]+):\/\/([^/]*)(\/.*)?$/u.exec(value);
      if (!match) {
        throw new Error(`Invalid URI: ${value}`);
      }
      const scheme = match[1];
      const authority = match[2];
      const pathPart = match[3] ?? "";
      return createUri({ scheme, authority, path: pathPart });
    },
  },
  ThemeColor,
  ThemeIcon,
  TreeItem,
  Disposable,
  EventEmitter,
  ProgressLocation,
  TreeItemCollapsibleState: {
    None: 0,
    Collapsed: 1,
    Expanded: 2,
  },
  env: {
    language: "fr",
  },
  l10n: {
    t: l10nT,
  },
  workspace: {
    getConfiguration,
    workspaceFolders: [],
    fs: {
      async stat() {
        const err = new Error("File not found");
        err.code = "FileNotFound";
        throw err;
      },
      async createDirectory() {},
    },
  },
  window: {
    createTreeView() {
      return { dispose() {} };
    },
    showErrorMessage() {
      return Promise.resolve(undefined);
    },
    showWarningMessage() {
      return Promise.resolve(undefined);
    },
    showInformationMessage() {
      return Promise.resolve(undefined);
    },
    async withProgress(_options, task) {
      return task({ report() {} });
    },
  },
  /** Helper tests : fixe sshFolders.configPath (ou autre). */
  __setConfig(key, value) {
    configStore.set(key, value);
  },
  __clearConfig() {
    configStore.clear();
  },
  __setWorkspaceFolders(folders) {
    module.exports.workspace.workspaceFolders = folders;
  },
};
