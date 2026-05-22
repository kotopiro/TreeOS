import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { AppProps } from '../types';
import {
  FileTextIcon,
  PlusIcon,
  HardDriveIcon,
  InfoIcon
} from '../shell/Icons';

interface Tab {
  id: string;
  path: string | null;
  title: string;
  content: string;
  savedContent: string;
  language: string;
}

function detectLang(path: string | null): string {
  if (!path) return 'Text';
  const ext = path.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = {
    ts: 'TypeScript', tsx: 'TSX', js: 'JavaScript', jsx: 'JSX',
    json: 'JSON', html: 'HTML', css: 'CSS', md: 'Markdown',
    sh: 'Shell', py: 'Python', txt: 'Text',
  };
  return map[ext ?? ''] ?? 'Text';
}

let TAB_ID = 0;

function newTab(path: string | null = null, content = ''): Tab {
  return {
    id: `tab-${++TAB_ID}`,
    path,
    title: path ? path.split('/').pop()! : 'Untitled',
    content,
    savedContent: content,
    language: detectLang(path),
  };
}

export function TextEditor({ kernel, args }: AppProps) {
  const [tabs, setTabs] = useState<Tab[]>([newTab()]);
  const [activeId, setActiveId] = useState(tabs[0].id);
  const [saveMsg, setSaveMsg] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Open file from args
  useEffect(() => {
    if (args?.filePath) {
      openFile(args.filePath);
    }
  }, []); // eslint-disable-line

  const active = tabs.find(t => t.id === activeId) ?? tabs[0];

  const openFile = useCallback(async (filePath: string) => {
    // Check if already open
    const existing = tabs.find(t => t.path === filePath);
    if (existing) { setActiveId(existing.id); return; }

    const content = await kernel.vfs.readFile(filePath).catch(() => '');
    const tab = newTab(filePath, content);
    setTabs(prev => [...prev, tab]);
    setActiveId(tab.id);
  }, [tabs, kernel]);

  // Listen for vfs changes to auto-reload
  useEffect(() => {
    return kernel.events.on('vfs:change', ({ path, op }) => {
      if (op === 'write') {
        setTabs(prev => prev.map(t => {
          if (t.path === path && t.content === t.savedContent) {
            // File changed externally, reload silently
            kernel.vfs.readFile(path).then(content => {
              setTabs(pp => pp.map(tt => tt.id === t.id ? { ...tt, content, savedContent: content } : tt));
            });
          }
          return t;
        }));
      }
    });
  }, [kernel]);

  const updateContent = (content: string) => {
    setTabs(prev => prev.map(t => t.id === activeId ? { ...t, content } : t));
  };

  const saveFile = useCallback(async () => {
    if (!active.path) {
      // "Save As" — prompt for path
      const path = prompt('保存先を入力してください:', '/home/user/document.txt');
      if (!path) return;
      await kernel.vfs.writeFile(path, active.content);
      setTabs(prev => prev.map(t => t.id === activeId
        ? { ...t, path, title: path.split('/').pop()!, savedContent: t.content, language: detectLang(path) }
        : t));
    } else {
      await kernel.vfs.writeFile(active.path, active.content);
      setTabs(prev => prev.map(t => t.id === activeId ? { ...t, savedContent: t.content } : t));
    }
    setSaveMsg('保存しました');
    setTimeout(() => setSaveMsg(''), 2000);
  }, [active, activeId, kernel]);

  const closeTab = (id: string) => {
    const tab = tabs.find(t => t.id === id);
    if (tab && tab.content !== tab.savedContent) {
      if (!confirm(`"${tab.title}" は変更されています。保存せずに閉じますか？`)) return;
    }
    const newTabs = tabs.filter(t => t.id !== id);
    if (newTabs.length === 0) {
      const fresh = newTab();
      setTabs([fresh]);
      setActiveId(fresh.id);
    } else {
      setTabs(newTabs);
      if (activeId === id) setActiveId(newTabs[newTabs.length - 1].id);
    }
  };

  const newTabAction = () => {
    const tab = newTab();
    setTabs(prev => [...prev, tab]);
    setActiveId(tab.id);
  };

  const isDirty = active.content !== active.savedContent;
  const lineCount = active.content.split('\n').length;
  const colCount  = active.content.split('\n').at(-1)?.length ?? 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      saveFile();
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end   = ta.selectionEnd;
      const newContent = active.content.slice(0, start) + '  ' + active.content.slice(end);
      updateContent(newContent);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div 
      className="editor-container"
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100%', 
        background: 'rgba(10, 12, 16, 0.45)', 
        backdropFilter: 'blur(20px)',
        color: '#e2e8f0', 
        fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
        fontSize: '13px'
      }}
    >
      {/* Tab bar */}
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          background: 'rgba(15, 23, 42, 0.6)', 
          borderBottom: '1px solid var(--glass-border)', 
          overflowX: 'auto', 
          minHeight: '38px' 
        }}
      >
        {tabs.map(tab => {
          const isActive = tab.id === activeId;
          return (
            <div
              key={tab.id}
              onClick={() => setActiveId(tab.id)}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px', 
                padding: '0 16px', 
                height: '38px',
                cursor: 'pointer', 
                whiteSpace: 'nowrap',
                background: isActive ? 'rgba(30, 41, 59, 0.5)' : 'transparent',
                borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)', 
                fontSize: '13px',
                transition: 'all 0.2s',
                borderRight: '1px solid rgba(255,255,255,0.03)'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center' }}>
                <FileTextIcon size={14} style={{ color: isActive ? 'var(--accent-secondary)' : 'var(--text-muted)' }} />
              </span>
              <span style={{ fontWeight: isActive ? 600 : 400 }}>{tab.title}</span>
              {tab.content !== tab.savedContent && (
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--status-danger)' }} />
              )}
              <button
                onClick={e => { e.stopPropagation(); closeTab(tab.id); }}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'var(--text-muted)', 
                  cursor: 'pointer', 
                  padding: '2px', 
                  fontSize: '14px', 
                  marginLeft: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '4px',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = 'var(--text-primary)';
                  e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                ✕
              </button>
            </div>
          );
        })}
        <button 
          onClick={newTabAction} 
          style={{ 
            padding: '6px 12px', 
            background: 'none', 
            border: 'none', 
            color: 'var(--text-muted)', 
            cursor: 'pointer', 
            fontSize: '16px',
            marginLeft: '8px',
            display: 'flex',
            alignItems: 'center',
            borderRadius: '4px',
            transition: 'background 0.2s'
          }} 
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          title="新規タブを開く"
        >
          <PlusIcon size={16} />
        </button>
      </div>

      {/* Toolbar */}
      <div 
        style={{ 
          padding: '6px 16px', 
          background: 'rgba(15, 23, 42, 0.4)', 
          borderBottom: '1px solid var(--glass-border)', 
          display: 'flex', 
          gap: '12px', 
          alignItems: 'center', 
          fontSize: '12px' 
        }}
      >
        <button 
          onClick={saveFile} 
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-primary)',
            borderRadius: '4px',
            padding: '4px 10px',
            cursor: 'pointer',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontWeight: 500,
            transition: 'background 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
          title="ファイルを保存 (Ctrl+S)"
        >
          <HardDriveIcon size={12} />
          <span>保存</span>
        </button>
        <button 
          onClick={newTabAction} 
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-primary)',
            borderRadius: '4px',
            padding: '4px 10px',
            cursor: 'pointer',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontWeight: 500,
            transition: 'background 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
        >
          <PlusIcon size={12} />
          <span>新規タブ</span>
        </button>
        <span style={{ color: 'rgba(255,255,255,0.08)' }}>|</span>
        <span style={{ color: isDirty ? 'var(--status-danger)' : 'var(--status-success)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          {saveMsg || (isDirty ? '● 未保存の変更' : '✓ 保存済み')}
        </span>
        <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '11px', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <InfoIcon size={12} style={{ color: 'var(--text-muted)' }} />
          <span>{active.language} · {active.path ?? 'Untitled'}</span>
        </span>
      </div>

      {/* Editor area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Line numbers */}
        <div 
          style={{ 
            background: 'rgba(10, 12, 16, 0.4)', 
            padding: '12px 10px', 
            textAlign: 'right', 
            color: 'rgba(255,255,255,0.2)',
            fontSize: '13px', 
            lineHeight: '20px', 
            userSelect: 'none', 
            minWidth: '48px', 
            overflow: 'hidden',
            borderRight: '1px solid var(--glass-border)' 
          }}
        >
          {active.content.split('\n').map((_, i) => (
            <div key={i} style={{ fontFamily: 'inherit' }}>{i + 1}</div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={active.content}
          onChange={e => updateContent(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          style={{ 
            flex: 1, 
            background: 'transparent', 
            color: '#e2e8f0', 
            border: 'none', 
            outline: 'none',
            padding: '12px 16px', 
            fontFamily: 'inherit', 
            fontSize: '13px', 
            lineHeight: '20px', 
            resize: 'none',
            tabSize: 2 
          }}
        />
      </div>

      {/* Status bar */}
      <div 
        style={{ 
          padding: '6px 16px', 
          background: 'rgba(15, 23, 42, 0.8)', 
          backdropFilter: 'blur(10px)',
          borderTop: '1px solid var(--glass-border)',
          color: 'var(--text-secondary)', 
          fontSize: '11px', 
          display: 'flex', 
          gap: '16px' 
        }}
      >
        <span>{active.language}</span>
        <span>行 {lineCount}, 列 {colCount + 1}</span>
        <span>{active.content.length} 文字</span>
        <span style={{ marginLeft: 'auto' }}>UTF-8 · Tab Size: 2</span>
      </div>
    </div>
  );
}
