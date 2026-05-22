import React, { useState, useEffect, useCallback } from 'react';
import type { AppProps, VFSStat } from '../types';
import {
  HomeIcon,
  MonitorIcon,
  FileTextIcon,
  DownloadIcon,
  ImageIcon,
  HardDriveIcon,
  FolderIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  RefreshCwIcon,
  ArrowUpIcon,
  ListIcon,
  GridIcon,
  GlobeIcon
} from '../shell/Icons';

// SVGベースのブックマーク定義
const BOOKMARKS = [
  { name: 'Home',      icon: <HomeIcon size={14} />,      path: '/home/user' },
  { name: 'Desktop',   icon: <MonitorIcon size={14} />,   path: '/home/user/Desktop' },
  { name: 'Documents', icon: <FileTextIcon size={14} />,  path: '/home/user/Documents' },
  { name: 'Downloads', icon: <DownloadIcon size={14} />,  path: '/home/user/Downloads' },
  { name: 'Pictures',  icon: <ImageIcon size={14} />,     path: '/home/user/Pictures' },
  { name: 'Root',      icon: <HardDriveIcon size={14} />, path: '/' },
];

function getFileIcon(stat: VFSStat, size = 16) {
  if (stat.type === 'dir') {
    return <FolderIcon size={size} style={{ color: 'var(--accent-secondary)' }} />;
  }
  const ext = stat.name.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'txt':
    case 'md':
    case 'json':
    case 'log':
      return <FileTextIcon size={size} style={{ color: '#a78bfa' }} />;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
      return <ImageIcon size={size} style={{ color: '#38bdf8' }} />;
    case 'html':
    case 'css':
    case 'js':
    case 'ts':
    case 'tsx':
    case 'jsx':
      return <GlobeIcon size={size} style={{ color: '#60a5fa' }} />;
    default:
      return <FileTextIcon size={size} style={{ color: '#cbd5e1' }} />;
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function FileManager({ kernel }: AppProps) {
  const [cwd, setCwd]           = useState('/home/user');
  const [entries, setEntries]   = useState<VFSStat[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView]         = useState<'grid' | 'list'>('list');
  const [ctxMenu, setCtxMenu]   = useState<{ x: number; y: number; target: VFSStat | null } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [creating, setCreating] = useState<'file' | 'dir' | null>(null);
  const [createName, setCreateName] = useState('');

  const load = useCallback(async (path: string) => {
    try {
      const stats = await kernel.vfs.readdirStats(path);
      const sorted = [...stats].sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      setEntries(sorted);
    } catch (e) {
      console.error('Failed to read dir', e);
      setEntries([]);
    }
    setSelected(null);
  }, [kernel]);

  useEffect(() => { load(cwd); }, [cwd, load]);

  useEffect(() => {
    const unsub = kernel.events.on('vfs:change', () => load(cwd));
    return unsub;
  }, [cwd, kernel, load]);

  const navigate = (path: string) => { setCwd(path); setSelected(null); };

  const goUp = () => {
    if (cwd === '/') return;
    const parts = cwd.split('/').filter(Boolean);
    parts.pop();
    navigate(parts.length === 0 ? '/' : '/' + parts.join('/'));
  };

  const openEntry = (stat: VFSStat) => {
    if (stat.type === 'dir') {
      navigate(stat.path);
    } else {
      kernel.events.emit('window:open', { appId: 'editor', args: { filePath: stat.path } });
    }
  };

  const handleContextMenu = (e: React.MouseEvent, stat: VFSStat | null) => {
    e.preventDefault();
    e.stopPropagation();
    setCtxMenu({ x: e.clientX, y: e.clientY, target: stat });
  };

  const doDelete = async (stat: VFSStat) => {
    await kernel.vfs.unlink(stat.path);
    await load(cwd);
    setCtxMenu(null);
  };

  const startRename = (stat: VFSStat) => {
    setRenaming(stat.path);
    setRenameVal(stat.name);
    setCtxMenu(null);
  };

  const commitRename = async () => {
    if (!renaming || !renameVal.trim()) { setRenaming(null); return; }
    const dir  = renaming.split('/').slice(0, -1).join('/') || '/';
    const newPath = dir + '/' + renameVal.trim();
    await kernel.vfs.rename(renaming, newPath);
    setRenaming(null);
    await load(cwd);
  };

  const commitCreate = async () => {
    if (!createName.trim()) { setCreating(null); return; }
    const path = cwd + (cwd === '/' ? '' : '/') + createName.trim();
    if (creating === 'dir') await kernel.vfs.mkdir(path);
    else await kernel.vfs.touch(path);
    setCreating(null);
    setCreateName('');
    await load(cwd);
  };

  const pathParts = cwd.split('/').filter(Boolean);

  return (
    <div 
      className="fm-container" 
      onClick={() => setCtxMenu(null)} 
      onContextMenu={e => handleContextMenu(e, null)}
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
        className="fm-sidebar"
        style={{
          width: '180px',
          background: 'rgba(10, 12, 16, 0.6)',
          borderRight: '1px solid var(--glass-border)',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto'
        }}
      >
        <div style={{ padding: '16px 16px 8px', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>Bookmarks</div>
        {BOOKMARKS.map(b => {
          const isActive = cwd === b.path;
          return (
            <div 
              key={b.path} 
              onClick={() => navigate(b.path)}
              style={{
                padding: '10px 16px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: isActive ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                borderLeft: isActive ? '3px solid var(--accent-primary)' : '3px solid transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'; }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ display: 'flex', alignItems: 'center' }}>{b.icon}</span>
              <span style={{ fontWeight: isActive ? 600 : 500 }}>{b.name}</span>
            </div>
          );
        })}
        <div style={{ padding: '20px 16px 8px', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>Actions</div>
        <div 
          onClick={() => { setCreating('file'); setCreateName(''); }}
          style={{
            padding: '10px 16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: 'var(--text-secondary)',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <span style={{ display: 'flex', alignItems: 'center' }}><PlusIcon size={14} /></span>
          <span>New File</span>
        </div>
        <div 
          onClick={() => { setCreating('dir'); setCreateName(''); }}
          style={{
            padding: '10px 16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: 'var(--text-secondary)',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <span style={{ display: 'flex', alignItems: 'center' }}><FolderIcon size={14} /></span>
          <span>New Folder</span>
        </div>
      </div>

      {/* Main Container */}
      <div 
        className="fm-main"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Toolbar */}
        <div 
          className="fm-toolbar"
          style={{
            padding: '10px 16px',
            background: 'rgba(15, 23, 42, 0.3)',
            borderBottom: '1px solid var(--glass-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <button 
            onClick={goUp} 
            disabled={cwd === '/'}
            style={{
              background: cwd === '/' ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.06)',
              border: '1px solid var(--glass-border)',
              color: cwd === '/' ? 'var(--text-muted)' : 'var(--text-primary)',
              borderRadius: '6px',
              padding: '6px 10px',
              cursor: cwd === '/' ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              transition: 'all 0.2s'
            }}
            onMouseEnter={e => { if (cwd !== '/') e.currentTarget.style.background = 'rgba(255,255,255,0.12)'; }}
            onMouseLeave={e => { if (cwd !== '/') e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
          >
            <ArrowUpIcon size={14} />
            <span>Up</span>
          </button>

          {/* Breadcrumb */}
          <div 
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              overflow: 'hidden',
              background: 'rgba(0, 0, 0, 0.2)',
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.04)'
            }}
          >
            <span 
              style={{ color: 'var(--accent-secondary)', cursor: 'pointer', fontWeight: 600 }} 
              onClick={() => navigate('/')}
            >
              Root
            </span>
            {pathParts.map((part, i) => {
              const path = '/' + pathParts.slice(0, i + 1).join('/');
              return (
                <React.Fragment key={path}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>/</span>
                  <span 
                    style={{ color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }} 
                    onClick={() => navigate(path)}
                  >
                    {part}
                  </span>
                </React.Fragment>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '4px', background: 'rgba(0,0,0,0.2)', padding: '2px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
            <button 
              onClick={() => setView('list')}
              style={{
                background: view === 'list' ? 'rgba(255,255,255,0.08)' : 'transparent',
                border: 'none',
                color: view === 'list' ? 'var(--accent-primary)' : 'var(--text-muted)',
                borderRadius: '4px',
                padding: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <ListIcon size={14} />
            </button>
            <button 
              onClick={() => setView('grid')}
              style={{
                background: view === 'grid' ? 'rgba(255,255,255,0.08)' : 'transparent',
                border: 'none',
                color: view === 'grid' ? 'var(--accent-primary)' : 'var(--text-muted)',
                borderRadius: '4px',
                padding: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <GridIcon size={14} />
            </button>
          </div>
        </div>

        {/* New Item Input Row */}
        {creating && (
          <div 
            style={{
              padding: '10px 16px',
              background: 'rgba(56, 189, 248, 0.08)',
              borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            <span style={{ color: 'var(--accent-secondary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
              {creating === 'dir' ? <FolderIcon size={14} /> : <FileTextIcon size={14} />}
              <span>New {creating === 'dir' ? 'Folder' : 'File'}:</span>
            </span>
            <input
              autoFocus
              value={createName}
              onChange={e => setCreateName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') commitCreate(); if (e.key === 'Escape') setCreating(null); }}
              style={{
                flex: 1,
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '6px',
                color: '#fff',
                padding: '6px 12px',
                fontSize: '13px',
                outline: 'none'
              }}
              placeholder={`Enter name...`}
            />
            <button 
              onClick={commitCreate}
              style={{
                background: 'var(--accent-primary)',
                border: 'none',
                color: '#fff',
                borderRadius: '6px',
                padding: '6px 12px',
                cursor: 'pointer',
                fontWeight: 500
              }}
            >
              Create
            </button>
            <button 
              onClick={() => setCreating(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              ✕
            </button>
          </div>
        )}

        {/* File View List/Grid */}
        <div 
          className="fm-files"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '8px 0'
          }}
        >
          {view === 'list' ? (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Header */}
              <div 
                style={{
                  display: 'flex',
                  padding: '8px 16px',
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  borderBottom: '1px solid rgba(255,255,255,0.02)',
                  marginBottom: '4px'
                }}
              >
                <span style={{ flex: 1 }}>Name</span>
                <span style={{ width: '80px', textAlign: 'right' }}>Size</span>
                <span style={{ width: '150px', paddingLeft: '24px' }}>Modified</span>
              </div>
              {entries.map(stat => {
                const isSelected = selected === stat.path;
                return (
                  <div
                    key={stat.path}
                    onClick={() => setSelected(stat.path)}
                    onDoubleClick={() => openEntry(stat)}
                    onContextMenu={e => handleContextMenu(e, stat)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '8px 16px',
                      cursor: 'pointer',
                      background: isSelected ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                      borderLeft: isSelected ? '3px solid var(--accent-primary)' : '3px solid transparent',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)'; }}
                    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', marginRight: '12px' }}>
                      {getFileIcon(stat, 16)}
                    </span>
                    <span 
                      style={{
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        color: stat.type === 'dir' ? 'var(--text-primary)' : 'var(--text-secondary)',
                        fontWeight: stat.type === 'dir' ? 600 : 400
                      }}
                    >
                      {renaming === stat.path ? (
                        <input
                          autoFocus 
                          value={renameVal}
                          onChange={e => setRenameVal(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRenaming(null); }}
                          onClick={e => e.stopPropagation()}
                          style={{
                            background: 'rgba(0,0,0,0.5)',
                            border: '1px solid var(--accent-primary)',
                            color: '#fff',
                            borderRadius: '4px',
                            padding: '2px 6px',
                            fontSize: '13px',
                            width: '200px',
                            outline: 'none'
                          }}
                        />
                      ) : stat.name}
                    </span>
                    <span style={{ width: '80px', color: 'var(--text-muted)', textAlign: 'right', fontSize: '12px' }}>
                      {stat.type === 'file' ? formatSize(stat.size) : '—'}
                    </span>
                    <span style={{ width: '150px', color: 'var(--text-muted)', fontSize: '12px', paddingLeft: '24px' }}>
                      {formatDate(stat.mtime)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Grid View */
            <div 
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                gap: '16px',
                padding: '16px'
              }}
            >
              {entries.map(stat => {
                const isSelected = selected === stat.path;
                return (
                  <div
                    key={stat.path}
                    onClick={() => setSelected(stat.path)}
                    onDoubleClick={() => openEntry(stat)}
                    onContextMenu={e => handleContextMenu(e, stat)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '12px 8px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      background: isSelected ? 'rgba(255,255,255,0.08)' : 'transparent',
                      border: isSelected ? '1px solid rgba(255,255,255,0.1)' : '1px solid transparent',
                      transition: 'all 0.15s ease',
                      width: '100px'
                    }}
                    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center' }}>
                      {getFileIcon(stat, 32)}
                    </span>
                    <span 
                      style={{
                        fontSize: '12px',
                        textAlign: 'center',
                        color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        width: '100%',
                        wordBreak: 'break-all',
                        fontWeight: stat.type === 'dir' ? 600 : 400
                      }}
                    >
                      {stat.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {entries.length === 0 && (
            <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <FolderIcon size={24} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
              <span>このフォルダは空です</span>
            </div>
          )}
        </div>

        {/* Status bar */}
        <div 
          style={{
            padding: '6px 16px',
            borderTop: '1px solid var(--glass-border)',
            fontSize: '11px',
            color: 'var(--text-muted)',
            display: 'flex',
            justifyContent: 'space-between',
            background: 'rgba(0,0,0,0.1)'
          }}
        >
          <span>{entries.length} 個の項目</span>
          {selected && <span>選択中: {entries.find(e => e.path === selected)?.name}</span>}
        </div>
      </div>

      {/* Context menu */}
      {ctxMenu && (
        <div
          onClick={e => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: ctxMenu.y,
            left: ctxMenu.x,
            background: 'rgba(15, 23, 42, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--glass-border)',
            borderRadius: '10px',
            padding: '6px 0',
            minWidth: '180px',
            zIndex: 99999,
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
          }}
        >
          {ctxMenu.target ? (
            <>
              <div 
                style={{
                  padding: '6px 14px',
                  color: 'var(--text-muted)',
                  fontSize: '11px',
                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                  marginBottom: '4px',
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {ctxMenu.target.name}
              </div>
              {ctxMenu.target.type === 'file' && (
                <CtxItem 
                  label="エディタで開く" 
                  icon={<FileTextIcon size={14} />} 
                  onClick={() => { openEntry(ctxMenu.target!); setCtxMenu(null); }} 
                />
              )}
              {ctxMenu.target.type === 'dir' && (
                <CtxItem 
                  label="フォルダを開く" 
                  icon={<FolderIcon size={14} />} 
                  onClick={() => { openEntry(ctxMenu.target!); setCtxMenu(null); }} 
                />
              )}
              <CtxItem 
                label="名前の変更" 
                icon={<EditIcon size={14} />} 
                onClick={() => startRename(ctxMenu.target!)} 
              />
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />
              <CtxItem 
                label="削除" 
                icon={<TrashIcon size={14} />} 
                danger 
                onClick={() => doDelete(ctxMenu.target!)} 
              />
            </>
          ) : (
            <>
              <CtxItem 
                label="新規ファイル" 
                icon={<PlusIcon size={14} />} 
                onClick={() => { setCreating('file'); setCreateName(''); setCtxMenu(null); }} 
              />
              <CtxItem 
                label="新規フォルダ" 
                icon={<FolderIcon size={14} />} 
                onClick={() => { setCreating('dir'); setCreateName(''); setCtxMenu(null); }} 
              />
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />
              <CtxItem 
                label="更新" 
                icon={<RefreshCwIcon size={14} />} 
                onClick={() => { load(cwd); setCtxMenu(null); }} 
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

interface CtxItemProps {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}

function CtxItem({ label, icon, onClick, danger = false }: CtxItemProps) {
  return (
    <div
      onClick={onClick}
      style={{
        padding: '8px 14px',
        color: danger ? 'var(--status-danger)' : 'var(--text-secondary)',
        fontSize: '13px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        transition: 'all 0.15s'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
        e.currentTarget.style.color = danger ? 'var(--status-danger)' : 'var(--text-primary)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = 'transparent';
        e.currentTarget.style.color = danger ? 'var(--status-danger)' : 'var(--text-secondary)';
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center' }}>{icon}</span>
      <span>{label}</span>
    </div>
  );
}
