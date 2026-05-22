import React, { useState, useEffect, useRef } from 'react';
import { APPS_MANIFEST } from './Desktop';
import { getAppIcon } from './Icons';

interface Props {
  onClose: () => void;
  onOpenApp: (id: string) => void;
}

export function Launcher({ onClose, onOpenApp }: Props) {
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 80);
  }, []);

  const filtered = APPS_MANIFEST.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.category.includes(search.toLowerCase())
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        bottom: 56,
        background: 'rgba(0,0,0,0.3)',
        zIndex: 9000,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: '0 0 24px',
        backdropFilter: 'blur(8px)'
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="os-launcher glass animate-slide-up"
        style={{
          width: 520,
          maxHeight: 520,
          background: 'rgba(10, 12, 16, 0.92)',
          border: '1px solid var(--glass-border)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.85)',
        }}
      >
        <input
          ref={inputRef}
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'Enter' && filtered.length > 0) { onOpenApp(filtered[0].id); onClose(); }
          }}
          placeholder="Search apps..."
          className="os-launcher-search"
        />

        <div className="os-launcher-grid">
          {filtered.map(app => (
            <div
              key={app.id}
              onClick={() => { onOpenApp(app.id); onClose(); }}
              className="os-launcher-app"
            >
              {getAppIcon(app.icon, 36)}
              <span className="os-launcher-app-name">{app.name}</span>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '20px 0', fontSize: 13, fontWeight: 500 }}>
            No apps found
          </div>
        )}
      </div>
    </div>
  );
}
