import React, { useState, useCallback } from 'react';
import type { AppProps } from '../types';
import { RefreshCwIcon, ShieldAlertIcon } from '../shell/Icons';

// Local SVG icons for high-fidelity UI
const ArrowLeftIcon = ({ size = 16, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
);

const ArrowRightIcon = ({ size = 16, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const LockIcon = ({ size = 12, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const GitHubIcon = ({ size = 20, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const GlobeIcon = ({ size = 16, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

const MOCK_PAGES: Record<string, { title: string; render: () => React.ReactElement }> = {
  'tree-os.pro': {
    title: 'Tree OS — The Next Generation WebOS',
    render: () => (
      <div 
        style={{ 
          padding: '40px', 
          color: '#e2e8f0', 
          background: 'linear-gradient(135deg, #090d16, #150f24)', 
          minHeight: '100%', 
          fontFamily: 'var(--font-sans)' 
        }}
      >
        <div 
          style={{ 
            fontSize: '48px', 
            fontWeight: 800, 
            background: 'linear-gradient(90deg, #38bdf8, #a78bfa)', 
            WebkitBackgroundClip: 'text', 
            WebkitTextFillColor: 'transparent', 
            marginBottom: '12px' 
          }}
        >
          Tree OS
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: '16px', marginBottom: '32px' }}>
          安全で、美しく、超高速なブラウザベースの次世代 WebOS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[
            { t: 'プレミアムガラスデザイン', d: '磨りガラス効果と微細なマイクロアニメーションを統合した最高峰のUI/UX。' },
            { t: '堅牢な仮想ファイルシステム', d: 'IndexedDBベースで、自動コミットエラーを排除したPOSIX準拠VFS。' },
            { t: 'マルチプロセス管理', d: '本物のOSのようなPID、シグナルハンドリング、子プロセス追跡を実現。' }
          ].map(f => (
            <div 
              key={f.t} 
              style={{ 
                background: 'rgba(255, 255, 255, 0.03)', 
                border: '1px solid var(--glass-border)', 
                borderRadius: '12px', 
                padding: '24px',
                boxShadow: '0 8px 32px 0 rgba(0,0,0,0.2)'
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', fontSize: '15px' }}>{f.t}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.6 }}>{f.d}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--accent-secondary)', textDecoration: 'none', fontWeight: 500, cursor: 'pointer' }}>
          <span>詳細ドキュメントを表示</span>
          <span>→</span>
        </div>
      </div>
    ),
  },
  'github.com': {
    title: 'GitHub · TreeOS/core',
    render: () => (
      <div style={{ background: '#0d1117', minHeight: '100%', color: '#e6edf3', fontFamily: 'var(--font-sans)', padding: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '24px' }}>
          <GitHubIcon size={28} style={{ color: '#fff' }} />
          <span style={{ fontSize: '20px', fontWeight: 600 }}>GitHub</span>
        </div>
        {[
          { name: 'TreeOS/core', desc: 'Beautiful & Premium browser-based OS with integrated high-performance POSIX shell, fit terminal and custom VFS.', stars: '8.4k', lang: 'TypeScript' },
          { name: 'TreeOS/apps', desc: 'Standard system applications suite built on frosted-glass premium design language.', stars: '3.1k', lang: 'React TSX' },
        ].map(r => (
          <div key={r.name} style={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '8px', padding: '20px', marginBottom: '16px' }}>
            <div style={{ color: '#58a6ff', fontWeight: 600, fontSize: '16px', marginBottom: '6px', cursor: 'pointer' }}>{r.name}</div>
            <div style={{ color: '#8b949e', fontSize: '13px', marginBottom: '12px', lineHeight: 1.5 }}>{r.desc}</div>
            <div style={{ display: 'flex', gap: '20px', fontSize: '12px', color: '#8b949e', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ color: '#e3b341' }}>★</span> {r.stars}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: r.lang === 'TypeScript' ? '#3178c6' : '#61dafb' }} />
                {r.lang}
              </span>
            </div>
          </div>
        ))}
      </div>
    ),
  },
  'developer.mozilla.org': {
    title: 'MDN Web Docs — Web APIs',
    render: () => (
      <div style={{ background: '#1b1b1f', minHeight: '100%', color: '#f4f4f5', fontFamily: 'var(--font-sans)', padding: '30px' }}>
        <div style={{ fontSize: '26px', fontWeight: 700, color: '#f43f5e', marginBottom: '8px' }}>MDN Web Docs</div>
        <div style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>Resources for developers, by developers</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          {[
            { name: 'IndexedDB API', desc: 'クライアント側で大量の構造化データを保存するための低レベルAPI。Tree OS の VFS はこれを完全に活用しています。' },
            { name: 'Web Audio API', desc: 'ブラウザ上で音声を制御・再生・生成するための強力なシステム。波形ビジュアライザなどに最適。' },
            { name: 'Service Workers', desc: 'ネットワークリクエストを代行受信し、オフラインキャッシュやプロキシ動作を可能にするバックグラウンドスクリプト。' },
            { name: 'Comlink API', desc: 'Web Workerとメインスレッド間で非同期にオブジェクトやメソッドを透過的に共有するためのRPCライブラリ。' }
          ].map(t => (
            <div 
              key={t.name} 
              style={{ 
                background: 'rgba(255,255,255,0.03)', 
                border: '1px solid rgba(255,255,255,0.05)', 
                borderRadius: '10px', 
                padding: '20px', 
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>{t.name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', lineHeight: 1.5 }}>{t.desc}</div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
};

function parseHost(url: string): string {
  try {
    const u = url.startsWith('http') ? url : 'https://' + url;
    return new URL(u).hostname.replace('www.', '');
  } catch { return url; }
}

export function Browser(_: AppProps) {
  const [urlInput, setUrlInput] = useState('tree-os.pro');
  const [currentUrl, setCurrentUrl] = useState('tree-os.pro');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<string[]>(['tree-os.pro']);
  const [histIdx, setHistIdx] = useState(0);

  const navigate = useCallback((raw: string) => {
    const host = parseHost(raw);
    setLoading(true);
    setTimeout(() => {
      setCurrentUrl(host);
      setUrlInput(host);
      setHistory(prev => [...prev.slice(0, histIdx + 1), host]);
      setHistIdx(prev => prev + 1);
      setLoading(false);
    }, 350 + Math.random() * 200);
  }, [histIdx]);

  const goBack = () => {
    if (histIdx > 0) { 
      const h = histIdx - 1; 
      setHistIdx(h); 
      setCurrentUrl(history[h]); 
      setUrlInput(history[h]); 
    }
  };
  
  const goForward = () => {
    if (histIdx < history.length - 1) { 
      const h = histIdx + 1; 
      setHistIdx(h); 
      setCurrentUrl(history[h]); 
      setUrlInput(history[h]); 
    }
  };

  const page = MOCK_PAGES[currentUrl];

  const BOOKMARKS = [
    { label: 'Tree OS', url: 'tree-os.pro' },
    { label: 'GitHub',  url: 'github.com' },
    { label: 'MDN',     url: 'developer.mozilla.org' },
  ];

  return (
    <div 
      className="browser-container"
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100%', 
        background: 'rgba(10, 12, 16, 0.45)',
        backdropFilter: 'blur(20px)',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-sans)'
      }}
    >
      {/* Toolbar */}
      <div 
        style={{ 
          background: 'rgba(15, 23, 42, 0.6)', 
          padding: '8px 16px', 
          borderBottom: '1px solid var(--glass-border)', 
          display: 'flex', 
          gap: '10px', 
          alignItems: 'center' 
        }}
      >
        <div style={{ display: 'flex', gap: '4px' }}>
          <button 
            onClick={goBack} 
            disabled={histIdx === 0}
            style={{
              background: histIdx === 0 ? 'rgba(255,255,255,0.01)' : 'rgba(255,255,255,0.06)',
              border: '1px solid var(--glass-border)',
              color: histIdx === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
              borderRadius: '6px',
              padding: '6px',
              cursor: histIdx === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <ArrowLeftIcon size={14} />
          </button>
          <button 
            onClick={goForward} 
            disabled={histIdx >= history.length - 1}
            style={{
              background: histIdx >= history.length - 1 ? 'rgba(255,255,255,0.01)' : 'rgba(255,255,255,0.06)',
              border: '1px solid var(--glass-border)',
              color: histIdx >= history.length - 1 ? 'var(--text-muted)' : 'var(--text-primary)',
              borderRadius: '6px',
              padding: '6px',
              cursor: histIdx >= history.length - 1 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <ArrowRightIcon size={14} />
          </button>
        </div>

        <button 
          onClick={() => navigate(currentUrl)}
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-primary)',
            borderRadius: '6px',
            padding: '6px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <RefreshCwIcon size={14} />
        </button>

        {/* Address Input */}
        <div 
          style={{ 
            flex: 1, 
            background: 'rgba(0, 0, 0, 0.3)', 
            borderRadius: '8px', 
            padding: '6px 12px', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '10px', 
            border: '1px solid rgba(255,255,255,0.08)' 
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', color: page ? 'var(--status-success)' : 'var(--status-warning)' }}>
            {page ? <LockIcon size={12} /> : <ShieldAlertIcon size={12} />}
          </span>
          <input
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && navigate(urlInput)}
            onFocus={e => e.target.select()}
            style={{ 
              flex: 1, 
              background: 'transparent', 
              border: 'none', 
              outline: 'none', 
              color: '#fff', 
              fontSize: '13px' 
            }}
          />
        </div>

        <button 
          onClick={() => navigate(urlInput)}
          style={{
            background: 'var(--accent-primary)',
            border: 'none',
            color: '#fff',
            borderRadius: '6px',
            padding: '6px 16px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 500
          }}
        >
          移動
        </button>
      </div>

      {/* Bookmark bar */}
      <div 
        style={{ 
          background: 'rgba(15, 23, 42, 0.3)', 
          padding: '6px 16px', 
          borderBottom: '1px solid var(--glass-border)', 
          display: 'flex', 
          gap: '8px' 
        }}
      >
        {BOOKMARKS.map(b => (
          <button 
            key={b.url} 
            onClick={() => navigate(b.url)} 
            style={{ 
              background: currentUrl === b.url ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-secondary)',
              borderRadius: '6px',
              fontSize: '11px',
              padding: '4px 10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
            onMouseLeave={e => e.currentTarget.style.background = currentUrl === b.url ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)'}
          >
            <GlobeIcon size={10} style={{ color: 'var(--text-muted)' }} />
            <span>{b.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', background: '#0a0d14' }}>
        {loading ? (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px', color: 'var(--text-muted)' }}>
            <div 
              style={{ 
                width: '40px', 
                height: '40px', 
                border: '3px solid rgba(255,255,255,0.05)', 
                borderTopColor: 'var(--accent-primary)', 
                borderRadius: '50%', 
                animation: 'browser-spin 0.8s linear infinite' 
              }} 
            />
            <style>{`
              @keyframes browser-spin { to { transform: rotate(360deg); } }
            `}</style>
            <div style={{ fontSize: '13px' }}>{currentUrl} を読み込み中...</div>
          </div>
        ) : page ? (
          page.render()
        ) : (
          <div 
            style={{ 
              height: '100%', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center', 
              color: 'var(--text-muted)', 
              gap: '16px', 
              background: '#090d16',
              padding: '20px'
            }}
          >
            <ShieldAlertIcon size={48} style={{ color: 'var(--status-warning)', opacity: 0.8 }} />
            <div style={{ fontSize: '18px', color: 'var(--text-primary)', fontWeight: 600 }}>接続できません</div>
            <div style={{ fontSize: '13px', maxWidth: '380px', textAlign: 'center', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              Tree OS はサンドボックス環境で動作しています。外部サイトの閲覧にはセキュアなWispプロキシの設定が必要です。
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
              推奨ホスト: tree-os.pro · github.com · developer.mozilla.org
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
