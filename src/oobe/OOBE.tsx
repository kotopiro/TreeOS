import React, { useState } from 'react';

interface Props {
  onComplete: () => void;
}

type Step = 'welcome' | 'configure' | 'setup';

const FEATURES = [
  {
    id: 'offline',
    label: 'Offline Functionality',
    desc: 'Use AnuraOS without an internet connection using Service Worker caching.',
    checked: true,
    required: true,
  },
  {
    id: 'persist',
    label: 'IndexedDB Filesystem',
    desc: 'Persist your files across sessions using the IndexedDB VFS engine.',
    checked: true,
    required: true,
  },
  {
    id: 'linux',
    label: 'Linux Emulation (v86)',
    desc: 'Run real Linux applications inside the browser via WebAssembly x86 emulation.',
    checked: false,
    required: false,
  },
  {
    id: 'opfs',
    label: 'Experimental OPFS Driver',
    desc: 'Use the Origin Private File System driver for improved filesystem performance.',
    checked: false,
    required: false,
  },
] as const;

// SVG illustration (clean line art, blue tones like AnuraOS)
function IllustrationWelcome() {
  return (
    <svg width="340" height="200" viewBox="0 0 340 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Monitor */}
      <rect x="90" y="30" width="160" height="110" rx="8" fill="none" stroke="#6699ff" strokeWidth="2"/>
      <rect x="90" y="30" width="160" height="22" rx="8" fill="#6699ff" fillOpacity="0.15"/>
      <circle cx="104" cy="41" r="4" fill="#ff5f57" opacity="0.8"/>
      <circle cx="118" cy="41" r="4" fill="#febc2e" opacity="0.8"/>
      <circle cx="132" cy="41" r="4" fill="#28c840" opacity="0.8"/>
      {/* Screen content */}
      <rect x="100" y="58" width="70" height="6" rx="3" fill="#6699ff" fillOpacity="0.4"/>
      <rect x="100" y="70" width="50" height="4" rx="2" fill="#6699ff" fillOpacity="0.25"/>
      <rect x="100" y="80" width="60" height="4" rx="2" fill="#6699ff" fillOpacity="0.25"/>
      <rect x="100" y="90" width="40" height="4" rx="2" fill="#6699ff" fillOpacity="0.25"/>
      {/* Terminal cursor */}
      <rect x="100" y="100" width="8" height="10" rx="1" fill="#00ff88" fillOpacity="0.8"/>
      {/* Stand */}
      <rect x="158" y="140" width="24" height="14" rx="2" fill="#6699ff" fillOpacity="0.3"/>
      <rect x="140" y="154" width="60" height="6" rx="3" fill="#6699ff" fillOpacity="0.3"/>
      {/* Person */}
      <circle cx="265" cy="55" r="16" fill="none" stroke="#6699ff" strokeWidth="2"/>
      <path d="M249 95 C249 78 281 78 281 95" fill="none" stroke="#6699ff" strokeWidth="2"/>
      <path d="M249 95 L244 130" stroke="#6699ff" strokeWidth="2" strokeLinecap="round"/>
      <path d="M281 95 L286 130" stroke="#6699ff" strokeWidth="2" strokeLinecap="round"/>
      <path d="M257 95 L265 130 L273 95" fill="none" stroke="#6699ff" strokeWidth="2"/>
      {/* Decorations */}
      <rect x="30" y="80" width="30" height="30" rx="4" fill="#f97316" fillOpacity="0.6" transform="rotate(15 45 95)"/>
      <circle cx="45" cy="160" r="6" fill="#ec4899" fillOpacity="0.7"/>
      <circle cx="305" cy="155" r="8" fill="#00ff88" fillOpacity="0.6"/>
    </svg>
  );
}

function IllustrationConfigure() {
  return (
    <svg width="300" height="240" viewBox="0 0 300 240" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="200" cy="120" r="60" fill="none" stroke="#6699ff" strokeWidth="2" strokeDasharray="8 4"/>
      <circle cx="200" cy="120" r="40" fill="#6699ff" fillOpacity="0.08" stroke="#6699ff" strokeWidth="1.5"/>
      <circle cx="200" cy="120" r="8" fill="#6699ff" fillOpacity="0.4"/>
      {/* Person */}
      <circle cx="90" cy="75" r="18" fill="none" stroke="#6699ff" strokeWidth="2"/>
      <path d="M72 118 C72 98 108 98 108 118" fill="none" stroke="#6699ff" strokeWidth="2"/>
      <path d="M72 118 L65 160" stroke="#6699ff" strokeWidth="2" strokeLinecap="round"/>
      <path d="M108 118 L115 160" stroke="#6699ff" strokeWidth="2" strokeLinecap="round"/>
      <path d="M82 118 L90 155 L98 118" fill="none" stroke="#6699ff" strokeWidth="2"/>
      <path d="M108 118 L150 110" stroke="#6699ff" strokeWidth="2" strokeLinecap="round"/>
      {/* Gear */}
      <path d="M195 95 L200 85 L205 95" fill="#f97316" fillOpacity="0.7"/>
      <rect x="70" y="170" width="50" height="8" rx="4" fill="#6699ff" fillOpacity="0.3"/>
      <rect x="70" y="183" width="35" height="6" rx="3" fill="#6699ff" fillOpacity="0.2"/>
    </svg>
  );
}

export function OOBE({ onComplete }: Props) {
  const [step, setStep] = useState<Step>('welcome');
  const [features, setFeatures] = useState<Record<string, boolean>>({
    offline: true, persist: true, linux: false, opfs: false,
  });
  const [progress, setProgress] = useState(0);
  const [setupMsg, setSetupMsg] = useState('Initializing filesystem...');

  const toggleFeature = (id: string) => {
    const f = FEATURES.find(x => x.id === id);
    if (f?.required) return;
    setFeatures(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const startSetup = () => {
    setStep('setup');
    const messages = [
      'Initializing IndexedDB engine...',
      'Bootstrapping virtual filesystem...',
      'Creating user directories...',
      'Loading shell environment...',
      'Starting desktop manager...',
      'Mounting system volumes...',
      'Applying configuration...',
      'System ready.',
    ];
    let i = 0;
    const tick = () => {
      if (i >= messages.length) { onComplete(); return; }
      setSetupMsg(messages[i]);
      setProgress(Math.round(((i + 1) / messages.length) * 100));
      i++;
      setTimeout(tick, 350 + Math.random() * 250);
    };
    setTimeout(tick, 200);
  };

  // ── Shared layout ────────────────────────────────────────────────────────
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <div style={{ width:'100%', height:'100vh', background:'#f8f9fa', display:'flex', alignItems:'center', justifyContent:'flex-start', padding:'0 0 0 10%', fontFamily:"system-ui,-apple-system,sans-serif", overflow:'hidden' }}>
      {children}
    </div>
  );

  // ── Step: Welcome ────────────────────────────────────────────────────────
  if (step === 'welcome') return (
    <Wrapper>
      <div style={{ maxWidth: 480 }}>
        <h1 style={{ fontSize: 40, fontWeight: 700, color: '#1a1a2e', marginBottom: 10, lineHeight: 1.1 }}>
          Welcome to AnuraOS
        </h1>
        <p style={{ fontSize: 18, color: '#888', marginBottom: 36, lineHeight: 1.5 }}>
          Effortless. Modern. Powerful.
        </p>
        <button
          onClick={() => setStep('configure')}
          style={{ background: '#4285f4', border: 'none', color: '#fff', padding: '12px 28px', borderRadius: 24, fontSize: 16, cursor: 'pointer', fontWeight: 500 }}
          onMouseEnter={e => (e.currentTarget.style.background = '#3367d6')}
          onMouseLeave={e => (e.currentTarget.style.background = '#4285f4')}
        >
          Get Started
        </button>
      </div>
      <div style={{ position: 'absolute', right: '8%', top: '50%', transform: 'translateY(-50%)', opacity: 0.9 }}>
        <IllustrationWelcome />
      </div>
    </Wrapper>
  );

  // ── Step: Configure ──────────────────────────────────────────────────────
  if (step === 'configure') return (
    <Wrapper>
      <div style={{ maxWidth: 480 }}>
        <h1 style={{ fontSize: 32, fontWeight: 700, color: '#1a1a2e', marginBottom: 8 }}>Choose your experience</h1>
        <p style={{ fontSize: 16, color: '#888', marginBottom: 28 }}>What kind of Anura user are you?</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
          {FEATURES.map(f => (
            <label key={f.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: f.required ? 'default' : 'pointer' }}>
              <div style={{ position: 'relative', marginTop: 2, flexShrink: 0 }}>
                <input
                  type="checkbox"
                  checked={features[f.id]}
                  onChange={() => toggleFeature(f.id)}
                  disabled={f.required}
                  style={{ width: 18, height: 18, accentColor: '#4285f4', cursor: f.required ? 'default' : 'pointer' }}
                />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 500, color: '#1a1a2e', marginBottom: 2 }}>{f.label}</div>
                <div style={{ fontSize: 13, color: '#999', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11 }}>ⓘ</span>{f.desc}
                </div>
              </div>
            </label>
          ))}
        </div>

        <div style={{ fontSize: 13, color: '#aaa', marginBottom: 24, display: 'flex', gap: 16 }}>
          <span>⬇ ~25 MB download</span>
          <span>ⓘ Features can be changed in Settings</span>
        </div>

        <button
          onClick={startSetup}
          style={{ background: '#4285f4', border: 'none', color: '#fff', padding: '12px 28px', borderRadius: 24, fontSize: 16, cursor: 'pointer', fontWeight: 500 }}
          onMouseEnter={e => (e.currentTarget.style.background = '#3367d6')}
          onMouseLeave={e => (e.currentTarget.style.background = '#4285f4')}
        >
          Finish
        </button>
      </div>
      <div style={{ position: 'absolute', right: '8%', top: '50%', transform: 'translateY(-50%)', opacity: 0.85 }}>
        <IllustrationConfigure />
      </div>
    </Wrapper>
  );

  // ── Step: Setup ──────────────────────────────────────────────────────────
  return (
    <div style={{ width:'100%', height:'100vh', background:'#1a1a2e', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', fontFamily:'system-ui', gap:0 }}>
      {/* Circular progress */}
      <svg width={200} height={200} viewBox="0 0 200 200">
        <circle cx={100} cy={100} r={82} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
        <circle
          cx={100} cy={100} r={82} fill="none"
          stroke="#4285f4" strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={`${2 * Math.PI * 82}`}
          strokeDashoffset={`${2 * Math.PI * 82 * (1 - progress / 100)}`}
          transform="rotate(-90 100 100)"
          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
        />
        <text x={100} y={108} textAnchor="middle" fill="white" fontSize={26} fontWeight={300} fontFamily="system-ui">{progress}%</text>
      </svg>
      <div style={{ marginTop: 32, fontSize: 22, fontWeight: 600, color: '#fff' }}>Setting up AnuraOS</div>
      <div style={{ marginTop: 10, fontSize: 14, color: '#666', height: 20 }}>{setupMsg}</div>
    </div>
  );
}
