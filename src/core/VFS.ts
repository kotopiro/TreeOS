import type { VFSNode, VFSStat } from '../types';
import type { EventBus } from './EventBus';

const DB_NAME = 'TreeOS_VFS';
const DB_VERSION = 3;
const STORE = 'nodes';

function parentOf(path: string): string {
  if (path === '/') return '/';
  const p = path.replace(/\/$/, '');
  const idx = p.lastIndexOf('/');
  return idx === 0 ? '/' : p.slice(0, idx);
}

function basename(path: string): string {
  const p = path.replace(/\/$/, '');
  return p.slice(p.lastIndexOf('/') + 1);
}

function normalize(path: string): string {
  const parts = path.split('/').filter(Boolean);
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === '..') resolved.pop();
    else if (part !== '.') resolved.push(part);
  }
  return '/' + resolved.join('/');
}

export class VirtualFileSystem {
  private db: IDBDatabase | null = null;
  private events: EventBus;

  constructor(events: EventBus) {
    this.events = events;
  }

  async init(): Promise<void> {
    await this._openDB();
    await this._bootstrap();
    console.log('[VFS] Initialized — IndexedDB backend ready');
  }

  private _openDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (e) => {
        const db = (e.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'path' });
          store.createIndex('parent', 'parent', { unique: false });
        }
      };

      req.onsuccess = () => { this.db = req.result; resolve(); };
      req.onerror  = () => reject(req.error);
    });
  }

  private _openTransaction(mode: IDBTransactionMode): IDBObjectStore {
    if (!this.db) throw new Error('VFS: not initialized');
    return this.db.transaction(STORE, mode).objectStore(STORE);
  }

  private _put(node: VFSNode): Promise<void> {
    return new Promise((resolve, reject) => {
      const s = this._openTransaction('readwrite');
      const r = s.put(node);
      r.onsuccess = () => resolve();
      r.onerror   = () => reject(r.error);
    });
  }

  private _get(path: string): Promise<VFSNode | undefined> {
    return new Promise((resolve) => {
      const s = this._openTransaction('readonly');
      const r = s.get(normalize(path));
      r.onsuccess = () => resolve(r.result as VFSNode | undefined);
      r.onerror   = () => resolve(undefined);
    });
  }

  private async _bootstrap(): Promise<void> {
    if (await this.exists('/')) return;

    const now = Date.now();
    const dirs = ['/', '/home', '/home/user', '/home/user/Documents',
      '/home/user/Downloads', '/home/user/Desktop', '/home/user/Pictures',
      '/bin', '/etc', '/tmp', '/usr', '/usr/bin', '/usr/local', '/var', '/var/log'];

    for (const dir of dirs) {
      await this._put({ path: dir, parent: parentOf(dir), type: 'dir', content: '',
        mode: 0o755, uid: 0, gid: 0, size: 0, atime: now, mtime: now, ctime: now });
    }

    const files: [string, string][] = [
      ['/home/user/readme.txt',
`Welcome to Tree OS v1.0
=======================
Filesystem: IndexedDB VFS (POSIX-compatible)
All changes persist across browser sessions.

Quick start:
  • Double-click desktop icons to open apps
  • Right-click desktop for context menu
  • Use the launcher (🚀) for all apps
  • Terminal supports real VFS commands

Filesystem structure:
  /home/user/     Your home directory
  /bin/           System binaries
  /etc/           Configuration files
  /tmp/           Temporary files (cleared on boot)`],

      ['/etc/hostname', 'treeos\n'],

      ['/etc/os-release',
`NAME="Tree OS"
VERSION="1.0"
ID=treeos
ID_LIKE=alpine
PRETTY_NAME="Tree OS 1.0 (WebAssembly)"
HOME_URL="https://treeos.local"
BUILD_DATE="${new Date().toISOString().slice(0,10)}"`],

      ['/etc/shells', '/bin/sh\n/bin/bash\n'],

      ['/home/user/.bashrc',
`# Tree OS Shell Config
export PS1="\\u@\\h:\\w\\$ "
export PATH="/bin:/usr/bin:/usr/local/bin"
export HOME="/home/user"
export USER="user"
alias ls="ls --color=auto"
alias ll="ls -la"
alias la="ls -A"
alias grep="grep --color=auto"
alias cls="clear"`],

      ['/home/user/.profile',
`# Tree OS profile
if [ -f ~/.bashrc ]; then . ~/.bashrc; fi`],

      ['/home/user/Documents/notes.txt',
`Personal Notes
==============
Created with Tree OS Text Editor.
This file is stored in IndexedDB.`],

      ['/var/log/boot.log',
`[${new Date().toISOString()}] Tree OS kernel starting...
[${new Date().toISOString()}] Mounting VFS (IndexedDB backend)...
[${new Date().toISOString()}] VFS mounted successfully.
[${new Date().toISOString()}] Loading shell environment...
[${new Date().toISOString()}] Desktop shell started.
[${new Date().toISOString()}] System ready.`],
    ];

    for (const [path, content] of files) {
      await this._put({ path, parent: parentOf(path), type: 'file', content,
        mode: 0o644, uid: 1000, gid: 1000, size: content.length,
        atime: now, mtime: now, ctime: now });
    }
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  async exists(path: string): Promise<boolean> {
    return !!(await this._get(normalize(path)));
  }

  async stat(path: string): Promise<VFSStat | null> {
    const node = await this._get(normalize(path));
    if (!node) return null;
    return {
      path: node.path,
      name: basename(node.path) || '/',
      type: node.type,
      size: node.type === 'file' ? node.content.length : 0,
      mtime: node.mtime,
      mode: node.mode,
    };
  }

  async readFile(path: string): Promise<string> {
    const node = await this._get(normalize(path));
    if (!node) throw new Error(`ENOENT: no such file: ${path}`);
    if (node.type !== 'file') throw new Error(`EISDIR: is a directory: ${path}`);
    return node.content;
  }

  async writeFile(path: string, content: string): Promise<void> {
    const p = normalize(path);
    const now = Date.now();
    const existing = await this._get(p);
    await this._put({
      path: p, parent: parentOf(p), type: 'file', content,
      mode: 0o644, uid: 1000, gid: 1000, size: content.length,
      atime: now, mtime: now, ctime: existing?.ctime ?? now,
    });
    this.events.emit('vfs:change', { path: p, op: 'write' });
  }

  async appendFile(path: string, data: string): Promise<void> {
    const existing = await this.readFile(path).catch(() => '');
    await this.writeFile(path, existing + data);
  }

  async mkdir(path: string, recursive = false): Promise<void> {
    const p = normalize(path);
    if (recursive) {
      const parts = p.split('/').filter(Boolean);
      let cur = '';
      for (const part of parts) {
        cur += '/' + part;
        if (!(await this.exists(cur))) await this.mkdir(cur);
      }
      return;
    }
    const now = Date.now();
    await this._put({ path: p, parent: parentOf(p), type: 'dir', content: '',
      mode: 0o755, uid: 1000, gid: 1000, size: 0, atime: now, mtime: now, ctime: now });
    this.events.emit('vfs:change', { path: p, op: 'mkdir' });
  }

  async readdir(path: string): Promise<string[]> {
    const p = normalize(path);
    return new Promise((resolve) => {
      const idx = this._openTransaction('readonly').index('parent');
      const req = idx.getAllKeys(IDBKeyRange.only(p));
      req.onsuccess = () => {
        const keys = (req.result as string[]).map(k => basename(k)).filter(Boolean);
        resolve(keys);
      };
      req.onerror = () => resolve([]);
    });
  }

  async readdirStats(path: string): Promise<VFSStat[]> {
    const p = normalize(path);
    return new Promise((resolve) => {
      const idx = this._openTransaction('readonly').index('parent');
      const req = idx.getAll(IDBKeyRange.only(p));
      req.onsuccess = () => {
        const nodes = req.result as VFSNode[];
        resolve(nodes.map(n => ({
          path: n.path, name: basename(n.path),
          type: n.type, size: n.type === 'file' ? n.content.length : 0,
          mtime: n.mtime, mode: n.mode,
        })));
      };
      req.onerror = () => resolve([]);
    });
  }

  async unlink(path: string): Promise<void> {
    const p = normalize(path);
    return new Promise((resolve, reject) => {
      const s = this._openTransaction('readwrite');
      const r = s.delete(p);
      r.onsuccess = () => { this.events.emit('vfs:change', { path: p, op: 'unlink' }); resolve(); };
      r.onerror   = () => reject(r.error);
    });
  }

  async rmdir(path: string): Promise<void> {
    const p = normalize(path);
    const children = await this.readdir(p);
    if (children.length > 0) throw new Error(`ENOTEMPTY: directory not empty: ${p}`);
    await this.unlink(p);
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    const from = normalize(oldPath);
    const to   = normalize(newPath);
    const node = await this._get(from);
    if (!node) throw new Error(`ENOENT: ${oldPath}`);
    await this._put({ ...node, path: to, parent: parentOf(to) });
    await this.unlink(from);
    this.events.emit('vfs:change', { path: to, op: 'rename' });
  }

  async touch(path: string): Promise<void> {
    const p = normalize(path);
    if (await this.exists(p)) {
      const node = await this._get(p);
      if (node) { node.atime = node.mtime = Date.now(); await this._put(node); }
    } else {
      await this.writeFile(p, '');
    }
  }

  // Resolve path relative to cwd
  resolve(cwd: string, path: string): string {
    if (path.startsWith('/')) return normalize(path);
    return normalize(cwd + '/' + path);
  }
}
