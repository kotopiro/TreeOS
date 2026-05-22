import React, { useRef, useCallback } from 'react';
import type { WindowState, AppProps } from '../types';
import type { KernelSystem } from '../core/Kernel';
import { Terminal }      from '../apps/Terminal';
import { FileManager }   from '../apps/FileManager';
import { TextEditor }    from '../apps/TextEditor';
import { Calculator }    from '../apps/Calculator';
import { Browser }       from '../apps/Browser';
import { SystemMonitor } from '../apps/SystemMonitor';
import { SettingsApp }   from '../apps/Settings';
import { About }         from '../apps/About';
import { getAppIcon }    from './Icons';

const MIN_W = 300, MIN_H = 200;

type Dir = 'n'|'ne'|'e'|'se'|'s'|'sw'|'w'|'nw';
const HANDLES: { dir: Dir; style: React.CSSProperties }[] = [
  { dir:'n',  style:{ top:-4, left:8, right:8, height:8, cursor:'ns-resize' } },
  { dir:'s',  style:{ bottom:-4, left:8, right:8, height:8, cursor:'ns-resize' } },
  { dir:'e',  style:{ right:-4, top:8, bottom:8, width:8, cursor:'ew-resize' } },
  { dir:'w',  style:{ left:-4, top:8, bottom:8, width:8, cursor:'ew-resize' } },
  { dir:'ne', style:{ top:-5, right:-5, width:14, height:14, cursor:'ne-resize' } },
  { dir:'nw', style:{ top:-5, left:-5, width:14, height:14, cursor:'nw-resize' } },
  { dir:'se', style:{ bottom:-5, right:-5, width:14, height:14, cursor:'se-resize' } },
  { dir:'sw', style:{ bottom:-5, left:-5, width:14, height:14, cursor:'sw-resize' } },
];

export interface WMCallbacks {
  onClose:    (id: string) => void;
  onFocus:    (id: string) => void;
  onMinimize: (id: string) => void;
  onMaximize: (id: string) => void;
  onMove:     (id: string, x: number, y: number) => void;
  onResize:   (id: string, x: number, y: number, w: number, h: number) => void;
}

interface AppExtra {
  wallpaperIdx:      number;
  onWallpaperChange: (i: number) => void;
  openApp:           (id: string, args?: Record<string, string>) => void;
}

function OsWindow({ win, kernel, extra, cbs }: {
  win: WindowState; kernel: KernelSystem; extra: AppExtra; cbs: WMCallbacks;
}) {
  const dragRef = useRef<{ sx:number; sy:number; wx:number; wy:number }|null>(null);

  const onTitleDown = useCallback((e: React.MouseEvent) => {
    if (win.maximized || e.button !== 0) return;
    e.preventDefault();
    cbs.onFocus(win.id);
    dragRef.current = { sx: e.clientX, sy: e.clientY, wx: win.x, wy: win.y };
    const mm = (me: MouseEvent) => {
      if (!dragRef.current) return;
      cbs.onMove(win.id,
        Math.max(0, dragRef.current.wx + me.clientX - dragRef.current.sx),
        Math.max(0, dragRef.current.wy + me.clientY - dragRef.current.sy));
    };
    const mu = () => { dragRef.current = null; document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); };
    document.addEventListener('mousemove', mm);
    document.addEventListener('mouseup', mu);
  }, [win.id, win.x, win.y, win.maximized, cbs]);

  const onResizeDown = useCallback((e: React.MouseEvent, dir: Dir) => {
    if (win.maximized) return;
    e.preventDefault(); e.stopPropagation();
    cbs.onFocus(win.id);
    const s = { sx: e.clientX, sy: e.clientY, wx: win.x, wy: win.y, ww: win.width, wh: win.height };
    const mm = (me: MouseEvent) => {
      const dx = me.clientX - s.sx, dy = me.clientY - s.sy;
      let { wx, wy, ww, wh } = s;
      if (dir.includes('e')) ww = Math.max(MIN_W, s.ww + dx);
      if (dir.includes('s')) wh = Math.max(MIN_H, s.wh + dy);
      if (dir.includes('w')) { ww = Math.max(MIN_W, s.ww - dx); if (ww > MIN_W) wx = s.wx + dx; }
      if (dir.includes('n')) { wh = Math.max(MIN_H, s.wh - dy); if (wh > MIN_H) wy = s.wy + dy; }
      cbs.onResize(win.id, wx, wy, ww, wh);
    };
    const mu = () => { document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); };
    document.addEventListener('mousemove', mm);
    document.addEventListener('mouseup', mu);
  }, [win, cbs]);

  if (win.minimized) return null;

  const boxStyle: React.CSSProperties = win.maximized
    ? { top: 0, left: 0, width: '100%', height: 'calc(100% - 56px)', borderRadius: 0 }
    : { top: win.y, left: win.x, width: win.width, height: win.height };

  const appProps: AppProps & AppExtra = { kernel, windowId: win.id, args: win.args, ...extra };

  return (
    <div
      onMouseDown={() => cbs.onFocus(win.id)}
      style={{ position: 'absolute', ...boxStyle, zIndex: win.zIndex, userSelect: 'none' }}
      className={`os-window glass ${win.focused ? 'active' : ''} animate-scale-in`}
    >
      {/* Resize handles (outside clip area) */}
      {!win.maximized && HANDLES.map(h => (
        <div key={h.dir} onMouseDown={e => onResizeDown(e, h.dir)}
          style={{ position: 'absolute', ...h.style, zIndex: 5 }} />
      ))}

      {/* Window body */}
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Title bar — ChromeOS style */}
        <div
          onMouseDown={onTitleDown}
          onDoubleClick={() => cbs.onMaximize(win.id)}
          className="os-window-titlebar"
          style={{ cursor: win.maximized ? 'default' : 'grab' }}
        >
          <div className="os-window-title">
            {getAppIcon(win.icon, 16)}
            <span style={{
              color: win.focused ? 'var(--text-primary)' : 'var(--text-secondary)',
              opacity: win.focused ? 1 : 0.6,
              transition: 'opacity var(--transition-fast)'
            }}>
              {win.title}
            </span>
          </div>
          {/* Controls on right */}
          <div style={{ display: 'flex', gap: 6 }} onMouseDown={e => e.stopPropagation()}>
            <button className="os-window-control-btn minimize" title="Minimize" onClick={() => cbs.onMinimize(win.id)} />
            <button className="os-window-control-btn maximize" title="Maximize" onClick={() => cbs.onMaximize(win.id)} />
            <button className="os-window-control-btn close" title="Close" onClick={() => cbs.onClose(win.id)} />
          </div>
        </div>

        {/* App content */}
        <div className="os-window-content">
          {win.appId === 'terminal' && <Terminal  {...appProps} />}
          {win.appId === 'files'    && <FileManager {...appProps} />}
          {win.appId === 'editor'   && <TextEditor {...appProps} />}
          {win.appId === 'browser'  && <Browser    {...appProps} />}
          {win.appId === 'calc'     && <Calculator  {...appProps} />}
          {win.appId === 'sysmon'   && <SystemMonitor {...appProps} />}
          {win.appId === 'settings' && <SettingsApp {...appProps} />}
          {win.appId === 'about'    && <About       {...appProps} />}
        </div>
      </div>
    </div>
  );
}

export function WindowManager({ windows, kernel, extra, cbs }: {
  windows: WindowState[]; kernel: KernelSystem; extra: AppExtra; cbs: WMCallbacks;
}) {
  return (
    <>
      {windows.map(win => (
        <OsWindow key={win.id} win={win} kernel={kernel} extra={extra} cbs={cbs} />
      ))}
    </>
  );
}
