// ─── VFS Types ────────────────────────────────────────────────────────────────
export interface VFSNode {
  path: string;
  parent: string;
  type: 'file' | 'dir';
  content: string;
  mode: number;
  uid: number;
  gid: number;
  size: number;
  atime: number;
  mtime: number;
  ctime: number;
}

export interface VFSStat {
  path: string;
  name: string;
  type: 'file' | 'dir';
  size: number;
  mtime: number;
  mode: number;
}

// ─── Process Types ────────────────────────────────────────────────────────────
export interface OSProcess {
  pid: number;
  name: string;
  appId: string;
  startTime: number;
  cpu: number;   // simulated %
  mem: number;   // simulated MB
}

// ─── App Types ────────────────────────────────────────────────────────────────
export interface AppManifest {
  id: string;
  name: string;
  icon: string;
  category: 'system' | 'tools' | 'media' | 'dev';
  singleton?: boolean; // only one instance allowed
}

export type AppFactory = (props: AppProps) => React.ReactElement;

export interface AppProps {
  kernel: import('./core/Kernel').KernelSystem;
  windowId: string;
  args?: Record<string, string>;
  // Desktop-level props passed through for Settings etc.
  wallpaperIdx?: number;
  onWallpaperChange?: (i: number) => void;
  openApp?: (appId: string, args?: Record<string, string>) => void;
}

// ─── Window Manager Types ─────────────────────────────────────────────────────
export interface WindowState {
  id: string;
  appId: string;
  title: string;
  icon: string;
  pid: number;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  focused: boolean;
  args?: Record<string, string>;
}

// ─── Event Types ──────────────────────────────────────────────────────────────
export type EventMap = {
  'window:open': { appId: string; args?: Record<string, string> };
  'window:close': { windowId: string };
  'window:focus': { windowId: string };
  'vfs:change': { path: string; op: 'write' | 'mkdir' | 'unlink' | 'rename' };
  'system:notify': { title: string; body: string; icon?: string };
  'system:wallpaper': { index: number };
};
