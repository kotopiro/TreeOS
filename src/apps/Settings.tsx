import React, { useState, useEffect } from 'react';
import type { AppProps } from '../types';
import { WALLPAPERS } from '../shell/Desktop';
import {
  ImageIcon,
  MonitorIcon,
  SettingsIcon,
  InfoIcon,
  GlobeIcon
} from '../shell/Icons';

// Local high-fidelity user & tree SVG icons
const UserIcon = ({ size = 16, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const TreeLogo = ({ size = 64, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="m12 2 10 16H2Z" fill="url(#tree-grad)" stroke="none" />
    <path d="M12 2v20" stroke="var(--accent-secondary)" strokeWidth="2" />
    <path d="M12 18H8m4-4H9m3-4h-2M12 6H7" stroke="var(--text-primary)" strokeWidth="1.5" />
    <path d="M12 18h4m-4-4h3m-3-4h2m-2-4h5" stroke="var(--text-primary)" strokeWidth="1.5" />
    <defs>
      <linearGradient id="tree-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.2" />
        <stop offset="100%" stopColor="var(--accent-secondary)" stopOpacity="0.6" />
      </linearGradient>
    </defs>
  </svg>
);

const SECTIONS = [
  { id: 'wallpaper', label: '壁紙とスタイル', icon: <ImageIcon size={14} /> },
  { id: 'display',   label: 'ディスプレイ',   icon: <MonitorIcon size={14} /> },
  { id: 'system',    label: 'システム情報',   icon: <SettingsIcon size={14} /> },
  { id: 'account',   label: 'アカウント',     icon: <UserIcon size={14} /> },
  { id: 'about',     label: 'Tree OS について', icon: <InfoIcon size={14} /> },
];

export function SettingsApp({ kernel, wallpaperIdx, onWallpaperChange }: AppProps) {
  const [section, setSection] = useState('wallpaper');
  const [hostname, setHostname] = useState('tree-os');
  const [username, setUsername] = useState('user');
  const [saved, setSaved]       = useState('');

  useEffect(() => {
    kernel.vfs.readFile('/etc/hostname')
      .then(h => setHostname(h.trim()))
      .catch(() => {});
  }, [kernel]);

  const saveHostname = async () => {
    await kernel.vfs.writeFile('/etc/hostname', hostname + '\n');
    setSaved('保存完了');
    setTimeout(() => setSaved(''), 2000);
  };

  return (
    <div 
      className="settings-app-container"
      style={{ 
        display: 'flex', 
        height: '100%', 
        background: 'rgba(10, 12, 16, 0.4)', 
        backdropFilter: 'blur(20px)',
        color: 'var(--text-primary)', 
        fontFamily: 'var(--font-sans)',
        fontSize: '13px' 
      }}
    >
      {/* Sidebar */}
      <div 
        style={{ 
          width: '200px', 
          background: 'rgba(10, 12, 16, 0.6)', 
          borderRight: '1px solid var(--glass-border)', 
          overflowY: 'auto' 
        }}
      >
        <div style={{ padding: '16px 16px 8px', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>Preferences</div>
        {SECTIONS.map(s => {
          const isActive = section === s.id;
          return (
            <div 
              key={s.id} 
              onClick={() => setSection(s.id)}
              style={{
                padding: '10px 16px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: isActive ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                borderLeft: isActive ? '3px solid var(--accent-primary)' : '3px solid transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'; }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ display: 'flex', alignItems: 'center' }}>{s.icon}</span>
              <span style={{ fontWeight: isActive ? 600 : 500 }}>{s.label}</span>
            </div>
          );
        })}
      </div>

      {/* Content Area */}
      <div 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: '28px',
          background: 'transparent'
        }}
      >
        {section === 'wallpaper' && (
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px', color: '#fff' }}>デスクトップ壁紙</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>デスクトップの背景デザインを選択します。</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '16px' }}>
              {WALLPAPERS.map((wp, i) => {
                const isSelected = wallpaperIdx === i;
                return (
                  <div key={i} onClick={() => onWallpaperChange?.(i)} style={{ cursor: 'pointer' }}>
                    <div 
                      style={{
                        height: '80px', 
                        borderRadius: '8px', 
                        background: wp.css,
                        border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--glass-border)',
                        boxShadow: isSelected ? '0 0 12px var(--accent-primary-glow)' : 'none',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => { if (!isSelected) e.currentTarget.style.transform = 'scale(1.03)'; }}
                      onMouseLeave={e => { if (!isSelected) e.currentTarget.style.transform = 'scale(1)'; }}
                    />
                    <div 
                      style={{ 
                        fontSize: '11px', 
                        color: isSelected ? 'var(--accent-secondary)' : 'var(--text-muted)', 
                        marginTop: '6px', 
                        textAlign: 'center',
                        fontWeight: isSelected ? 600 : 400
                      }}
                    >
                      {wp.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {section === 'display' && (
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px', color: '#fff' }}>ディスプレイ情報</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>現在の解像度およびモニタ仕様です。</p>
            <div 
              style={{ 
                background: 'rgba(0, 0, 0, 0.2)', 
                border: '1px solid var(--glass-border)',
                borderRadius: '10px', 
                padding: '16px 20px' 
              }}
            >
              {[
                ['画面解像度', `${window.innerWidth} × ${window.innerHeight}`],
                ['ピクセル比 (DPR)', `${window.devicePixelRatio}×`],
                ['色深度', `${window.screen?.colorDepth ?? 24}-bit`],
                ['画面の向き', window.screen?.orientation?.type ?? 'landscape-primary'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '13px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{k}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'system' && (
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px', color: '#fff' }}>システム詳細</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Tree OS の構成コア情報です。</p>
            <div 
              style={{ 
                background: 'rgba(0, 0, 0, 0.2)', 
                border: '1px solid var(--glass-border)',
                borderRadius: '10px', 
                padding: '16px 20px' 
              }}
            >
              {[
                ['オペレーティングシステム', 'Tree OS 2.5 Pro'],
                ['カーネル技術', 'WebAssembly / ECMAScript Next'],
                ['ファイルシステム (VFS)', 'IndexedDB Backend (POSIX Core)'],
                ['プラットフォーム', navigator.platform],
                ['システム言語', navigator.language],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{k}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'account' && (
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px', color: '#fff' }}>アカウント設定</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>ユーザー名およびローカルホスト名を編集します。</p>
            <div 
              style={{ 
                background: 'rgba(0, 0, 0, 0.2)', 
                border: '1px solid var(--glass-border)',
                borderRadius: '10px', 
                padding: '24px' 
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                <div 
                  style={{ 
                    width: '60px', 
                    height: '60px', 
                    borderRadius: '50%', 
                    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    color: '#fff',
                    boxShadow: '0 4px 14px var(--accent-primary-glow)'
                  }}
                >
                  <UserIcon size={28} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: '#fff', fontSize: '15px' }}>{username}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>OS特権管理者 / Root Administrator</div>
                </div>
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-muted)', fontSize: '12px' }}>管理者名</label>
                <input 
                  value={username} 
                  onChange={e => setUsername(e.target.value)}
                  style={{
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid var(--glass-border)',
                    color: '#fff',
                    borderRadius: '6px',
                    padding: '8px 12px',
                    fontSize: '13px',
                    outline: 'none',
                    width: '100%',
                    transition: 'border-color 0.2s'
                  }} 
                  onFocus={e => e.currentTarget.style.borderColor = 'var(--accent-primary)'}
                  onBlur={e => e.currentTarget.style.borderColor = 'var(--glass-border)'}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-muted)', fontSize: '12px' }}>ホスト名 (Hostname)</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input 
                    value={hostname} 
                    onChange={e => setHostname(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && saveHostname()}
                    style={{
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid var(--glass-border)',
                      color: '#fff',
                      borderRadius: '6px',
                      padding: '8px 12px',
                      fontSize: '13px',
                      outline: 'none',
                      flex: 1,
                      transition: 'border-color 0.2s'
                    }} 
                    onFocus={e => e.currentTarget.style.borderColor = 'var(--accent-primary)'}
                    onBlur={e => e.currentTarget.style.borderColor = 'var(--glass-border)'}
                  />
                  <button 
                    onClick={saveHostname} 
                    style={{
                      background: 'var(--accent-primary)',
                      border: 'none',
                      color: '#fff',
                      borderRadius: '6px',
                      padding: '8px 16px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 500,
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.15)'}
                    onMouseLeave={e => e.currentTarget.style.filter = 'none'}
                  >
                    {saved || '適用'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'about' && (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '16px' }}>
              <TreeLogo size={72} />
            </div>
            <div 
              style={{ 
                fontSize: '28px', 
                fontWeight: 700, 
                background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))', 
                WebkitBackgroundClip: 'text', 
                WebkitTextFillColor: 'transparent', 
                marginBottom: '6px' 
              }}
            >
              Tree OS
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '28px' }}>
              Version 2.5 Pro — 次世代 WebOS エディション
            </div>
            <div 
              style={{ 
                background: 'rgba(0,0,0,0.2)', 
                border: '1px solid var(--glass-border)',
                borderRadius: '10px', 
                padding: '16px 20px', 
                textAlign: 'left' 
              }}
            >
              {[
                ['開発ベースライン', 'Tree OS Core Team (antigravity pair)'],
                ['ライセンス', 'MIT Open Source (MercuryWorkshop derivatives)'],
                ['仮想ファイルシステム', 'Safe-Commit IndexedDB Transaction (POSIX)'],
                ['ウィンドウマネージャ', 'AliceWM 2.0 (React Responsive Component)'],
                ['ターミナル', 'xterm.js & Custom POSIX interactive shell'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{k}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
