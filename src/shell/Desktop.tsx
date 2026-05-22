import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { KernelSystem } from '../core/Kernel';
import type { WindowState } from '../types';
import { WindowManager, type WMCallbacks } from './WindowManager';
import { Taskbar }       from './Taskbar';
import { Launcher }      from './Launcher';
import { QuickSettings } from './QuickSettings';
import { Notifications, type NotifItem } from './Notifications';
import { getAppIcon } from './Icons';

// ── App manifest table ───────────────────────────────────────────────────────
export const APPS_MANIFEST = [
  { id:'terminal', name:'Terminal',       icon:'terminal', category:'system', w:640, h:440 },
  { id:'files',    name:'Files',          icon:'files',    category:'system', w:600, h:460 },
  { id:'editor',   name:'Text Editor',    icon:'editor',   category:'tools',  w:640, h:500 },
  { id:'browser',  name:'Browser',        icon:'browser',  category:'tools',  w:720, h:520 },
  { id:'calc',     name:'Calculator',     icon:'calc',     category:'tools',  w:290, h:510 },
  { id:'sysmon',   name:'System Monitor', icon:'sysmon',   category:'system', w:620, h:460 },
  { id:'settings', name:'Settings',       icon:'settings', category:'system', w:620, h:520, singleton: true },
  { id:'about',    name:'About',          icon:'about',    category:'system', w:420, h:490, singleton: true },
] as const;

// ── Wallpapers ────────────────────────────────────────────────────────────────
export const WALLPAPERS = [
  { name:'Nocturne',  css:'radial-gradient(ellipse at 30% 40%,#0d1540,#080818 40%,#130828 70%,#080818)' },
  { name:'Chromatic', css:'linear-gradient(135deg,#7c3aed 0%,#db2777 50%,#f97316 100%)' },
  { name:'Ocean',     css:'linear-gradient(135deg,#071428,#0c2a50 40%,#083a60 70%,#071428)' },
  { name:'Forest',    css:'linear-gradient(160deg,#071407,#0c280c 40%,#183018 70%,#071407)' },
  { name:'Twilight',  css:'linear-gradient(160deg,#180a20,#2a0d33 30%,#180828 60%,#280a1a)' },
  { name:'Ember',     css:'radial-gradient(ellipse at 50% 85%,#3a1200,#180600 40%,#060000)' },
  { name:'Glacier',   css:'linear-gradient(160deg,#081828,#0c1e30 40%,#162e3e 70%,#081828)' },
  { name:'Aurora',    css:'radial-gradient(ellipse at 20% 60%,#001810,#002e1e 30%,#001828 60%,#080008)' },
];

// ── Desktop icons (right column) ──────────────────────────────────────────────
const DESKTOP_ICONS = ['terminal','files','editor','browser','settings','about'];

let WIN_ID = 0;
let NOTIF_ID = 0;

export function Desktop({ kernel }: { kernel: KernelSystem }) {
  const [windows,   setWindows]   = useState<WindowState[]>([]);
  const [zTop,      setZTop]      = useState(100);
  const [wpIdx,     setWpIdx]     = useState(() => parseInt(localStorage.getItem('tree_wp') ?? '1'));
  const [notifs,    setNotifs]    = useState<NotifItem[]>([]);
  const [launcher,  setLauncher]  = useState(false);
  const [quickOpen, setQuick]     = useState(false);
  const [ctxMenu,   setCtxMenu]   = useState<{x:number;y:number}|null>(null);
  const windowsRef = useRef(windows);
  windowsRef.current = windows;

  // Boot notification
  useEffect(() => {
    setTimeout(() => notify('about', 'Tree OS Ready', 'Virtual POSIX VFS successfully mounted. System stabilized.'), 1200);
  }, []);

  // Listen to kernel events
  useEffect(() => {
    const u1 = kernel.events.on('window:open',   ({ appId, args }) => openApp(appId, args));
    const u2 = kernel.events.on('system:notify', ({ title, body, icon }) => notify(icon ?? 'about', title, body));
    return () => { u1(); u2(); };
  }, []); // eslint-disable-line

  // Custom event from taskbar pinned buttons
  useEffect(() => {
    const h = (e: Event) => openApp((e as CustomEvent<string>).detail);
    window.addEventListener('tree:openapp', h);
    return () => window.removeEventListener('tree:openapp', h);
  }, []); // eslint-disable-line

  const notify = useCallback((icon: string, title: string, body: string) => {
    const id = ++NOTIF_ID;
    setNotifs(prev => [...prev, { id, icon, title, body }]);
    setTimeout(() => setNotifs(prev => prev.filter(n => n.id !== id)), 5000);
  }, []);

  const changeWallpaper = useCallback((i: number) => {
    setWpIdx(i);
    localStorage.setItem('tree_wp', String(i));
  }, []);

  // ── Window management ──────────────────────────────────────────────────────
  const openApp = useCallback((appId: string, args?: Record<string,string>) => {
    const def = APPS_MANIFEST.find(a => a.id === appId);
    if (!def) return;

    // Singleton
    if ('singleton' in def && def.singleton) {
      const ex = windowsRef.current.find(w => w.appId === appId);
      if (ex) { focusWindow(ex.id); return; }
    }

    const newZ = zTop + 1;
    setZTop(newZ);
    const id = `w${++WIN_ID}`;
    const pid = kernel.processManager.spawn(def.name, appId);
    const offset = (WIN_ID % 10) * 28;

    setWindows(prev => [...prev.map(w => ({...w, focused:false})), {
      id, appId, pid, title: def.name, icon: def.icon,
      x: 60 + offset, y: 44 + offset,
      width: def.w, height: def.h, minWidth: 300, minHeight: 200,
      zIndex: newZ, minimized: false, maximized: false, focused: true,
      args,
    }]);
  }, [zTop, kernel]);

  const focusWindow = useCallback((id: string) => {
    setZTop(z => {
      const nz = z + 1;
      setWindows(prev => prev.map(w => ({ ...w, focused: w.id === id, zIndex: w.id === id ? nz : w.zIndex })));
      return nz;
    });
  }, []);

  const closeWindow = useCallback((id: string) => {
    const win = windowsRef.current.find(w => w.id === id);
    if (win) kernel.processManager.kill(win.pid);
    setWindows(prev => prev.filter(w => w.id !== id));
  }, [kernel]);

  const minimizeWindow  = useCallback((id:string) => setWindows(p => p.map(w => w.id===id ? {...w,minimized:!w.minimized} : w)), []);
  const maximizeWindow  = useCallback((id:string) => setWindows(p => p.map(w => w.id===id ? {...w,maximized:!w.maximized,minimized:false} : w)), []);
  const moveWindow      = useCallback((id:string, x:number, y:number) => setWindows(p => p.map(w => w.id===id ? {...w,x,y} : w)), []);
  const resizeWindow    = useCallback((id:string, x:number, y:number, width:number, height:number) => setWindows(p => p.map(w => w.id===id ? {...w,x,y,width,height} : w)), []);

  const cbs: WMCallbacks = { onClose:closeWindow, onFocus:focusWindow, onMinimize:minimizeWindow, onMaximize:maximizeWindow, onMove:moveWindow, onResize:resizeWindow };
  const extra = { wallpaperIdx:wpIdx, onWallpaperChange:changeWallpaper, openApp };

  const wallpaper = WALLPAPERS[wpIdx].css;

  const closeAll = () => { [...windowsRef.current].forEach(w => closeWindow(w.id)); };

  return (
    <div
      onClick={() => { setCtxMenu(null); setLauncher(false); setQuick(false); }}
      onContextMenu={e => { e.preventDefault(); setCtxMenu({x:e.clientX, y:e.clientY}); }}
      style={{ width:'100%', height:'100vh', position:'relative', overflow:'hidden',
        background: wallpaper, fontFamily:"var(--font-sans)" }}
    >
      {/* Decorative Gradients for SVGs */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <defs>
          <linearGradient id="accent-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-primary)" />
            <stop offset="100%" stopColor="var(--accent-secondary)" />
          </linearGradient>
        </defs>
      </svg>

      {/* Subtle dot grid */}
      <div style={{ position:'absolute', inset:0, backgroundImage:'radial-gradient(rgba(255,255,255,0.02) 1px,transparent 1px)', backgroundSize:'28px 28px', pointerEvents:'none' }} />

      {/* Desktop shortcuts — right column */}
      <div style={{ position:'absolute', top:24, right:24, display:'flex', flexDirection:'column', gap:12 }}>
        {DESKTOP_ICONS.map(id => {
          const app = APPS_MANIFEST.find(a => a.id === id)!;
          return (
            <div
              key={id}
              onDoubleClick={() => openApp(id)}
              className="os-desktop-shortcut"
            >
              {getAppIcon(app.icon, 36)}
              <span className="os-desktop-shortcut-name">{app.name}</span>
            </div>
          );
        })}
      </div>

      {/* Hint */}
      {windows.length === 0 && (
        <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', textAlign:'center', pointerEvents:'none' }}>
          <div style={{ fontSize:14, color:'rgba(255,255,255,0.25)', fontWeight: 500, letterSpacing: '0.05em' }}>ダブルクリックでアプリを開く  ·  右クリックでメニュー</div>
        </div>
      )}

      {/* Windows */}
      <WindowManager windows={windows} kernel={kernel} extra={extra} cbs={cbs} />

      {/* Launcher overlay */}
      {launcher && <Launcher onClose={() => setLauncher(false)} onOpenApp={id => { openApp(id); setLauncher(false); }} />}

      {/* Quick settings */}
      {quickOpen && <QuickSettings onClose={() => setQuick(false)} wallpaperIdx={wpIdx} onWallpaperChange={changeWallpaper} />}

      {/* Notifications */}
      <Notifications items={notifs} onDismiss={id => setNotifs(p => p.filter(n => n.id !== id))} />

      {/* Context menu */}
      {ctxMenu && (
        <div onClick={e => e.stopPropagation()} style={{
          position:'fixed', top:ctxMenu.y, left:ctxMenu.x,
          background:'rgba(10, 12, 16, 0.95)', border:'1px solid var(--glass-border)',
          borderRadius:12, padding:'6px 0', minWidth:210, zIndex:99999,
          boxShadow:'0 16px 48px rgba(0,0,0,0.7)', backdropFilter: 'blur(20px)',
        }}>
          <CtxLabel label="Launch App" />
          {APPS_MANIFEST.slice(0,5).map(app => (
            <CtxItem key={app.id} label={app.name} icon={app.icon}
              onClick={() => { openApp(app.id); setCtxMenu(null); }} />
          ))}
          <CtxSep />
          <CtxItem label="Settings" icon="settings" onClick={() => { openApp('settings'); setCtxMenu(null); }} />
          <CtxItem label="About"    icon="about" onClick={() => { openApp('about');    setCtxMenu(null); }} />
          <CtxSep />
          <CtxItem label="Close All Windows" icon="close" danger onClick={() => { closeAll(); setCtxMenu(null); }} />
        </div>
      )}

      {/* Taskbar */}
      <Taskbar
        windows={windows} launcherOpen={launcher} quickOpen={quickOpen}
        onToggleLauncher={() => { setLauncher(!launcher); setQuick(false); }}
        onToggleQuickSettings={() => { setQuick(!quickOpen); setLauncher(false); }}
        onFocusWindow={focusWindow}
        onMinimizeWindow={minimizeWindow}
      />
    </div>
  );
}

const CtxLabel = ({ label }: { label: string }) => (
  <div style={{ padding:'6px 16px 4px', fontSize:10, color:'var(--text-secondary)', fontWeight: 600, textTransform:'uppercase', letterSpacing:1.5 }}>{label}</div>
);
const CtxSep = () => (
  <div style={{ height:1, background:'var(--glass-border)', margin:'6px 0' }} />
);
function CtxItem({ label, icon, onClick, danger=false }: { label:string; icon:string; onClick:()=>void; danger?:boolean }) {
  return (
    <div onClick={onClick} style={{ padding:'8px 16px', color:danger?'var(--status-danger)':'var(--text-primary)', fontSize:13, cursor:'pointer', display:'flex', gap:12, alignItems:'center', transition:'background var(--transition-fast)' }}
      onMouseEnter={e => (e.currentTarget.style.background='rgba(255,255,255,0.06)')}
      onMouseLeave={e => (e.currentTarget.style.background='transparent')}
    >
      <span style={{ display:'flex', alignItems:'center', width:16, height:16 }}>
        {getAppIcon(icon, 16)}
      </span>
      <span style={{ fontWeight: 500 }}>{label}</span>
    </div>
  );
}
