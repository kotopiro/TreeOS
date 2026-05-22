import React, { useEffect } from 'react';
import { getAppIcon } from './Icons';

export interface NotifItem { id: number; title: string; body: string; icon: string; }

export function Notifications({ items, onDismiss }: { items: NotifItem[]; onDismiss: (id: number) => void }) {
  return (
    <div style={{ position: 'fixed', top: 16, right: 16, width: 320, zIndex: 99998, display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none' }}>
      {items.map(n => <Toast key={n.id} item={n} onDismiss={onDismiss} />)}
    </div>
  );
}

function Toast({ item, onDismiss }: { item: NotifItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onDismiss(item.id), 4500);
    return () => clearTimeout(t);
  }, [item.id, onDismiss]);

  return (
    <div
      className="glass animate-slide-up"
      style={{
        background: 'rgba(10, 12, 16, 0.95)',
        border: '1px solid var(--glass-border)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 16px',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
        pointerEvents: 'all',
      }}
    >
      <span style={{ flexShrink: 0, marginTop: '2px' }}>{getAppIcon(item.icon, 20)}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{item.title}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{item.body}</div>
      </div>
      <button
        onClick={() => onDismiss(item.id)}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--text-muted)',
          cursor: 'pointer',
          fontSize: 14,
          lineHeight: 1,
          flexShrink: 0,
          transition: 'color var(--transition-fast)',
        }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
      >
        ✕
      </button>
    </div>
  );
}
