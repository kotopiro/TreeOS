import React, { useState } from 'react';
import { WALLPAPERS } from './Desktop';
import { BellIcon, GlobeIcon, SettingsIcon, PowerIcon } from './Icons';

interface Props {
  onClose: () => void;
  wallpaperIdx: number;
  onWallpaperChange: (i: number) => void;
}

export function QuickSettings({ onClose, wallpaperIdx, onWallpaperChange }: Props) {
  const [volume, setVolume]     = useState(70);
  const [brightness, setBright] = useState(80);
  const [wifi, setWifi]         = useState(true);
  const [dark, setDark]         = useState(true);
  const [dnd, setDnd]           = useState(false);

  const Toggle = ({ label, children, on, toggle }: { label:string; children:React.ReactNode; on:boolean; toggle:()=>void }) => (
    <div
      onClick={toggle}
      className="glass-interactive"
      style={{
        background: on ? 'rgba(0, 255, 136, 0.12)' : 'var(--bg-tertiary)',
        borderColor: on ? 'rgba(0, 255, 136, 0.3)' : 'var(--glass-border)',
        borderRadius: 'var(--radius-md)',
        padding: '12px',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <span style={{ color: on ? 'var(--accent-primary)' : 'var(--text-primary)', display: 'flex', alignItems: 'center' }}>
        {children}
      </span>
      <span style={{ fontSize: 10, color: on ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
    </div>
  );

  const Slider = ({ children, value, onChange }: { children:React.ReactNode; value:number; onChange:(v:number)=>void }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>{children}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={e => onChange(+e.target.value)}
        style={{
          flex: 1,
          accentColor: 'var(--accent-secondary)',
          background: 'rgba(255, 255, 255, 0.1)',
          height: '4px',
          borderRadius: '2px',
          outline: 'none',
        }}
      />
      <span style={{ color: 'var(--text-secondary)', fontSize: 11, minWidth: 32, textAlign: 'right', fontWeight: 600 }}>{value}%</span>
    </div>
  );

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, bottom: 56, zIndex: 9000 }}>
      <div
        onClick={e => e.stopPropagation()}
        className="os-quick-settings glass animate-scale-in"
        style={{
          position: 'absolute',
          right: 16,
          bottom: 16,
          width: 320,
          background: 'rgba(10, 12, 16, 0.95)',
          border: '1px solid var(--glass-border)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.8)',
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: 4 }}>
          QUICK PANEL
        </div>

        {/* Toggles */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Toggle label="Wi-Fi" on={wifi} toggle={() => setWifi(!wifi)}>
            <GlobeIcon size={18} />
          </Toggle>
          <Toggle label="DND Mode" on={dnd} toggle={() => setDnd(!dnd)}>
            <BellIcon size={18} />
          </Toggle>
          <Toggle label="Dark Theme" on={dark} toggle={() => setDark(!dark)}>
            <SettingsIcon size={18} />
          </Toggle>
          <Toggle label="Bluetooth" on={false} toggle={() => {}}>
            <PowerIcon size={18} />
          </Toggle>
        </div>

        {/* Sliders */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Slider value={volume} onChange={setVolume}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
          </Slider>
          <Slider value={brightness} onChange={setBright}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          </Slider>
        </div>

        {/* Wallpaper quick pick */}
        <div>
          <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 8, letterSpacing: '0.05em' }}>WALLPAPER</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {WALLPAPERS.slice(0, 8).map((wp, i) => (
              <div
                key={i}
                onClick={() => onWallpaperChange(i)}
                style={{
                  height: 36,
                  borderRadius: 'var(--radius-sm)',
                  background: wp.css,
                  cursor: 'pointer',
                  border: wallpaperIdx === i ? '2px solid var(--accent-primary)' : '1px solid var(--glass-border)',
                  boxShadow: wallpaperIdx === i ? '0 0 8px var(--accent-primary)' : 'none',
                  transition: 'all var(--transition-fast)',
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Tree OS v1.0</span>
          <button
            onClick={onClose}
            className="glass"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-secondary)',
              borderRadius: 'var(--radius-sm)',
              padding: '4px 12px',
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: 600,
              transition: 'background var(--transition-fast)',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
