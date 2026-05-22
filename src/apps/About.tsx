import React, { useEffect, useState } from 'react';
import type { AppProps } from '../types';

export function About({ kernel }: AppProps) {
  const [procs, setProcs] = useState(0);
  const [hostname, setHostname] = useState('anuraos');

  useEffect(() => {
    setProcs(kernel.processes.size);
    kernel.vfs.readFile('/etc/hostname').then(h => setHostname(h.trim())).catch(() => {});
  }, [kernel]);

  const specs = [
    ['OS',         'AnuraOS 2.0'],
    ['Kernel',     'WebAssembly / V8'],
    ['VFS',        'IndexedDB (POSIX-compat)'],
    ['WM',         'AliceWM (React)'],
    ['Shell',      'Chimerix Shell v0.3.0'],
    ['Hostname',   hostname],
    ['Processes',  String(procs)],
    ['Resolution', `${window.innerWidth} × ${window.innerHeight}`],
    ['Runtime',    navigator.userAgent.split('/').pop()?.split(' ')[0] ?? 'Unknown'],
  ];

  return (
    <div style={{ height: '100%', background: '#0a0a14', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#ddd', padding: 32, gap: 20 }}>
      <div style={{ fontSize: 64 }}>🌐</div>
      <div>
        <div style={{ fontSize: 30, fontWeight: 700, textAlign: 'center', background: 'linear-gradient(90deg,#00ff88,#00aaff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          AnuraOS
        </div>
        <div style={{ color: '#555', fontSize: 13, textAlign: 'center', marginTop: 4 }}>Version 2.0 — WebAssembly Edition</div>
      </div>
      <div style={{ width: '100%', maxWidth: 340, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden' }}>
        {specs.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', padding: '9px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: 13, justifyContent: 'space-between' }}>
            <span style={{ color: '#555' }}>{k}</span>
            <span style={{ color: '#bbb' }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 11, color: '#333', textAlign: 'center' }}>
        Based on AnuraOS by Mercury Workshop · MIT License
      </div>
    </div>
  );
}
