import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { AppProps, OSProcess } from '../types';

const HISTORY_LEN = 60;

function LineChart({ data, color, fill, height = 80 }: { data: number[]; color: string; fill: string; height?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    [25, 50, 75].forEach(pct => {
      const y = H - (pct / 100) * H;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    });

    if (data.length < 2) return;

    const pts = data.map((v, i) => [(i / (data.length - 1)) * W, H - (Math.min(100, v) / 100) * H] as [number, number]);

    // Fill
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }, [data, color, fill]);

  return (
    <canvas
      ref={canvasRef}
      width={500} height={height}
      style={{ width: '100%', height, background: 'rgba(0,0,0,0.3)', borderRadius: 6, display: 'block' }}
    />
  );
}

export function SystemMonitor({ kernel }: AppProps) {
  const [cpuHistory, setCpuHistory] = useState<number[]>(() => Array.from({ length: HISTORY_LEN }, () => 5));
  const [ramHistory, setRamHistory] = useState<number[]>(() => Array.from({ length: HISTORY_LEN }, () => 50));
  const [cpu, setCpu] = useState(5);
  const [ram, setRam] = useState(50);
  const [processes, setProcesses] = useState<OSProcess[]>([]);
  const [tab, setTab]             = useState<'overview' | 'processes'>('overview');
  const [sortBy, setSortBy]       = useState<'pid' | 'cpu' | 'mem' | 'name'>('pid');

  const tick = useCallback(() => {
    kernel.tickProcesses();

    const procs = Array.from(kernel.processes.values());
    const totalCpu = Math.min(95, procs.reduce((s, p) => s + p.cpu, 0) + Math.random() * 3);
    const totalRam = Math.min(85, procs.reduce((s, p) => s + p.mem, 0) / 4 + 20 + Math.random() * 2);

    setCpu(Math.round(totalCpu * 10) / 10);
    setRam(Math.round(totalRam * 10) / 10);
    setCpuHistory(prev => [...prev.slice(1), totalCpu]);
    setRamHistory(prev => [...prev.slice(1), totalRam]);
    setProcesses([...procs]);
  }, [kernel]);

  useEffect(() => {
    const t = setInterval(tick, 1000);
    tick();
    return () => clearInterval(t);
  }, [tick]);

  const sortedProcs = [...processes].sort((a, b) => {
    if (sortBy === 'pid')  return a.pid - b.pid;
    if (sortBy === 'cpu')  return b.cpu - a.cpu;
    if (sortBy === 'mem')  return b.mem - a.mem;
    return a.name.localeCompare(b.name);
  });

  const uptime = (() => {
    const s = Math.round((Date.now() - processes[0]?.startTime) / 1000 || 0);
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    return h > 0 ? `${h}h ${m % 60}m` : `${m}m ${s % 60}s`;
  })();

  const StatCard = ({ label, value, color, sub }: { label: string; value: string; color: string; sub?: string }) => (
    <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: '12px 16px', flex: 1 }}>
      <div style={{ fontSize: 11, color: '#555', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>{sub}</div>}
    </div>
  );

  const SortHeader = ({ col, label }: { col: typeof sortBy; label: string }) => (
    <th
      style={{ textAlign: 'right', padding: '5px 12px', fontWeight: 400, cursor: 'pointer',
        color: sortBy === col ? '#99bbff' : '#555' }}
      onClick={() => setSortBy(col)}
    >{label} {sortBy === col ? '▾' : ''}</th>
  );

  return (
    <div style={{ height: '100%', background: '#0d0d1a', color: '#ddd', display: 'flex', flexDirection: 'column', fontSize: 13 }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', background: '#111122', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        {(['overview', 'processes'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '8px 20px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, textTransform: 'capitalize',
            color: tab === t ? '#fff' : '#555', borderBottom: tab === t ? '2px solid #6699ff' : '2px solid transparent',
          }}>{t}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {/* Stat cards */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            <StatCard label="CPU"       value={`${cpu}%`}        color="#00ff88" sub="JavaScript Engine" />
            <StatCard label="Memory"    value={`${ram}%`}        color="#00aaff" sub="IndexedDB + Heap" />
            <StatCard label="Processes" value={String(processes.length)} color="#ffaa44" sub="Running" />
            <StatCard label="Uptime"    value={uptime}           color="#cc88ff" />
          </div>

          {/* CPU chart */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: '#888' }}>CPU Usage</span>
              <span style={{ fontSize: 12, color: '#00ff88' }}>{cpu}%</span>
            </div>
            <LineChart data={cpuHistory} color="#00ff88" fill="rgba(0,255,136,0.1)" />
          </div>

          {/* RAM chart */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: '#888' }}>Memory Usage</span>
              <span style={{ fontSize: 12, color: '#00aaff' }}>{ram}%</span>
            </div>
            <LineChart data={ramHistory} color="#00aaff" fill="rgba(0,170,255,0.1)" />
          </div>

          <div style={{ marginBottom: 6, fontSize: 11, color: '#444', display: 'flex', gap: 20 }}>
            <span><span style={{ color: '#00ff88' }}>■</span> CPU</span>
            <span><span style={{ color: '#00aaff' }}>■</span> Memory</span>
            <span style={{ marginLeft: 'auto' }}>1s interval · last {HISTORY_LEN}s</span>
          </div>

          {/* System info */}
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '12px 14px', fontSize: 12, color: '#666', lineHeight: 2 }}>
            <div>OS: AnuraOS 2.0 (WebAssembly)</div>
            <div>Kernel: JavaScript/V8 Engine</div>
            <div>VFS: IndexedDB backend</div>
            <div>Resolution: {window.innerWidth} × {window.innerHeight}</div>
            <div>User Agent: {navigator.userAgent.split(' ').pop()}</div>
          </div>
        </div>
      )}

      {tab === 'processes' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead style={{ position: 'sticky', top: 0, background: '#0d0d1a', zIndex: 1 }}>
              <tr style={{ color: '#555', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <SortHeader col="pid"  label="PID" />
                <th style={{ textAlign: 'left', padding: '5px 12px', fontWeight: 400, color: sortBy === 'name' ? '#99bbff' : '#555', cursor: 'pointer' }} onClick={() => setSortBy('name')}>Name</th>
                <SortHeader col="cpu"  label="CPU%" />
                <SortHeader col="mem"  label="MEM" />
                <th style={{ textAlign: 'left', padding: '5px 12px', fontWeight: 400, color: '#555' }}>App</th>
                <th style={{ padding: '5px 12px', fontWeight: 400, color: '#555' }}></th>
              </tr>
            </thead>
            <tbody>
              {sortedProcs.map(p => (
                <tr key={p.pid} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <td style={{ textAlign: 'right', padding: '6px 12px', color: '#555' }}>{p.pid}</td>
                  <td style={{ padding: '6px 12px', color: '#ccc' }}>{p.name}</td>
                  <td style={{ textAlign: 'right', padding: '6px 12px', color: p.cpu > 5 ? '#ffaa44' : '#888' }}>{p.cpu.toFixed(1)}%</td>
                  <td style={{ textAlign: 'right', padding: '6px 12px', color: '#888' }}>{p.mem.toFixed(0)} MB</td>
                  <td style={{ padding: '6px 12px', color: '#555' }}>{p.appId}</td>
                  <td style={{ padding: '6px 12px' }}>
                    {p.appId !== 'kernel' && p.appId !== 'system' && (
                      <button
                        onClick={() => kernel.killProcess(p.pid)}
                        style={{ background: 'rgba(255,80,80,0.15)', border: '1px solid rgba(255,80,80,0.3)', color: '#ff7070',
                          borderRadius: 4, padding: '1px 6px', cursor: 'pointer', fontSize: 11 }}
                      >Kill</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
