import React, { useEffect, useState } from 'react';
import { KernelSystem } from './core/Kernel';
import { Desktop }       from './shell/Desktop';
import { OOBE }          from './oobe/OOBE';

type Phase = 'oobe' | 'booting' | 'ready';

const BOOT_MSGS = [
  'Loading AnuraOS kernel...',
  'Initializing IndexedDB VFS...',
  'Bootstrapping filesystem...',
  'Mounting virtual drives...',
  'Starting desktop shell...',
];

function BootSplash({ msg }: { msg: string }) {
  return (
    <div style={{ width:'100%', height:'100vh', background:'#050510', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', fontFamily:'system-ui', gap:28 }}>
      <div style={{ fontSize:60 }}>🌐</div>
      <div style={{ fontSize:32, fontWeight:700, background:'linear-gradient(90deg,#00ff88,#00aaff)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
        AnuraOS
      </div>
      {/* Spinner */}
      <svg width={48} height={48} viewBox="0 0 48 48">
        <circle cx={24} cy={24} r={20} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={4} />
        <circle cx={24} cy={24} r={20} fill="none" stroke="#4285f4" strokeWidth={4}
          strokeLinecap="round" strokeDasharray="40 90" transform="rotate(-90 24 24)">
          <animateTransform attributeName="transform" type="rotate" from="-90 24 24" to="270 24 24" dur="0.9s" repeatCount="indefinite" />
        </circle>
      </svg>
      <div style={{ fontSize:13, color:'#555', marginTop:-10, height:18 }}>{msg}</div>
    </div>
  );
}

export function BootSystem() {
  const [kernel]  = useState(() => new KernelSystem());
  const [phase,   setPhase]   = useState<Phase>(() =>
    localStorage.getItem('anura_oobe') === 'done' ? 'booting' : 'oobe'
  );
  const [bootMsg, setBootMsg] = useState(BOOT_MSGS[0]);

  const doKernelBoot = React.useCallback(async () => {
    setPhase('booting');
    for (let i = 0; i < BOOT_MSGS.length; i++) {
      setBootMsg(BOOT_MSGS[i]);
      await new Promise(r => setTimeout(r, 300 + Math.random() * 200));
    }
    await kernel.boot();
    setPhase('ready');
  }, [kernel]);

  useEffect(() => {
    if (phase === 'booting') doKernelBoot();
  }, []); // eslint-disable-line

  const handleOOBEComplete = () => {
    localStorage.setItem('anura_oobe', 'done');
    doKernelBoot();
  };

  if (phase === 'oobe')    return <OOBE onComplete={handleOOBEComplete} />;
  if (phase === 'booting') return <BootSplash msg={bootMsg} />;
  return <Desktop kernel={kernel} />;
}
