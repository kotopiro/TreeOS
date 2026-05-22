import React, { useState, useEffect } from 'react';
import type { WindowState } from '../types';
import { APPS_MANIFEST } from './Desktop';
import { getAppIcon, GridIcon } from './Icons';

interface Props {
  windows:               WindowState[];
  launcherOpen:          boolean;
  quickOpen:             boolean;
  onToggleLauncher:      () => void;
  onToggleQuickSettings: () => void;
  onFocusWindow:         (id: string) => void;
  onMinimizeWindow:      (id: string) => void;
}

const PINNED = ['terminal', 'files', 'editor', 'browser', 'sysmon', 'settings'];

function useTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  return time;
}

function AppBtn({ appId, windows, onFocus, onMinimize, onOpen }: {
  appId: string;
  windows: WindowState[];
  onFocus: (id: string) => void;
  onMinimize: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const manifest = APPS_MANIFEST.find(a => a.id === appId);
  if (!manifest) return null;
  const openWins = windows.filter(w => w.appId === appId);
  const active   = openWins.some(w => w.focused && !w.minimized);
  const hasOpen  = openWins.length > 0;

  const handleClick = () => {
    if (!hasOpen) { onOpen(appId); return; }
    const win = openWins[openWins.length - 1];
    if (win.minimized || !win.focused) onFocus(win.id);
    else onMinimize(win.id);
  };

  return (
    <div
      onClick={handleClick}
      title={manifest.name}
      className={`os-taskbar-item ${active ? 'active' : ''}`}
    >
      {getAppIcon(manifest.icon, 24)}
    </div>
  );
}

export function Taskbar({ windows, launcherOpen, quickOpen, onToggleLauncher, onToggleQuickSettings, onFocusWindow, onMinimizeWindow }: Props) {
  const time = useTime();

  const timeStr = time.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  const dateStr = time.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });

  // Window list (non-pinned apps, minimized windows)
  const extraWindows = windows.filter(w => !PINNED.includes(w.appId));

  return (
    <div
      className="os-taskbar glass"
      style={{
        position: 'absolute',
        bottom: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        height: '56px',
        zIndex: 8000,
      }}
    >
      {/* Launcher button — left */}
      <button
        onClick={onToggleLauncher}
        title="App Launcher"
        className={`os-taskbar-item ${launcherOpen ? 'active' : ''}`}
        style={{ background: 'transparent', border: 'none' }}
      >
        <GridIcon size={22} style={{ stroke: launcherOpen ? 'var(--accent-primary)' : 'currentColor' }} />
      </button>

      <div className="os-taskbar-separator" />

      {/* Pinned apps — center-left */}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        {PINNED.map(id => (
          <AppBtn
            key={id} appId={id} windows={windows}
            onFocus={onFocusWindow} onMinimize={onMinimizeWindow}
            onOpen={id => { window.dispatchEvent(new CustomEvent('tree:openapp', { detail: id })); }}
          />
        ))}
      </div>

      {/* Extra open windows */}
      {extraWindows.length > 0 && (
        <>
          <div className="os-taskbar-separator" />
          <div style={{ display: 'flex', gap: 6, overflow: 'hidden', maxWidth: '300px' }}>
            {extraWindows.map(win => (
              <button
                key={win.id}
                onClick={() => win.minimized ? onFocusWindow(win.id) : (win.focused ? onMinimizeWindow(win.id) : onFocusWindow(win.id))}
                className={`os-taskbar-item ${win.focused && !win.minimized ? 'active' : ''}`}
                style={{
                  background: 'transparent', border: 'none', width: 'auto', padding: '0 12px', gap: '8px',
                  display: 'flex', alignItems: 'center', fontSize: '12px'
                }}
              >
                {getAppIcon(win.icon, 18)}
                <span style={{ maxWidth: '80px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
                  {win.title}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="os-taskbar-separator" />

      {/* System tray — right */}
      <button
        onClick={onToggleQuickSettings}
        className="os-taskbar-system"
        style={{
          border: 'none',
          cursor: 'pointer',
          outline: 'none',
          background: quickOpen ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)',
          transition: 'all var(--transition-fast)',
        }}
      >
        {/* Dynamic Wi-Fi, Audio, Battery icon placeholders (SVG style) */}
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.8 }}>
          <path d="M5 12.55a11 11 0 0 1 14.08 0" />
          <path d="M1.42 9a16 16 0 0 1 21.16 0" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" strokeWidth="3" />
        </svg>

        <div style={{ height: '14px', width: '1px', background: 'var(--glass-border)' }} />

        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.1 }}>{timeStr}</div>
          <div style={{ fontSize: '9px', color: 'var(--text-secondary)', lineHeight: 1.1, marginTop: '2px' }}>{dateStr}</div>
        </div>
      </button>
    </div>
  );
}
