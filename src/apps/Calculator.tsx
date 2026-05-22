import React, { useState, useCallback } from 'react';
import type { AppProps } from '../types';

type BtnDef = { label: string; col?: string; wide?: boolean; isOp?: boolean; action: () => void };

export function Calculator(_: AppProps) {
  const [display, setDisplay] = useState('0');
  const [expr, setExpr]       = useState('');
  const [prev, setPrev]       = useState<number | null>(null);
  const [op, setOp]           = useState<string | null>(null);
  const [newNum, setNewNum]   = useState(false);

  const fmt = (n: number): string => {
    if (!isFinite(n)) return 'エラー';
    const s = parseFloat(n.toFixed(10)).toString();
    return s.length > 12 ? n.toExponential(4) : s;
  };

  const calc = (a: number, b: number, o: string): number => {
    if (o === '+') return a + b;
    if (o === '−') return a - b;
    if (o === '×') return a * b;
    if (o === '÷') return b !== 0 ? a / b : NaN;
    return b;
  };

  const pushDigit = useCallback((d: string) => {
    if (newNum) { 
      setDisplay(d === '.' ? '0.' : d); 
      setNewNum(false); 
    } else {
      if (d === '.' && display.includes('.')) return;
      setDisplay(display === '0' && d !== '.' ? d : display + d);
    }
  }, [display, newNum]);

  const pushOp = useCallback((o: string) => {
    const val = parseFloat(display);
    if (op !== null && !newNum) {
      const res = calc(prev!, val, op);
      setDisplay(fmt(res)); 
      setPrev(res);
    } else { 
      setPrev(val); 
    }
    setOp(o);
    setExpr(`${fmt(prev ?? parseFloat(display))} ${o}`);
    setNewNum(true);
  }, [display, op, prev, newNum]);

  const equals = useCallback(() => {
    if (op === null || prev === null) return;
    const val = parseFloat(display);
    const res = calc(prev, val, op);
    setExpr(`${fmt(prev)} ${op} ${fmt(val)} =`);
    setDisplay(fmt(res));
    setOp(null); 
    setPrev(null); 
    setNewNum(true);
  }, [display, op, prev]);

  const clear = () => { 
    setDisplay('0'); 
    setPrev(null); 
    setOp(null); 
    setNewNum(false); 
    setExpr(''); 
  };

  const B = (label: string, action: () => void, isOp = false, wide = false): BtnDef =>
    ({ label, action, isOp, wide });

  const rows: BtnDef[][] = [
    [B('AC', clear, false), B('±', () => setDisplay(fmt(-parseFloat(display))), false),
     B('%', () => setDisplay(fmt(parseFloat(display)/100)), false), B('÷', () => pushOp('÷'), true)],
    [B('7', () => pushDigit('7')), B('8', () => pushDigit('8')), B('9', () => pushDigit('9')), B('×', () => pushOp('×'), true)],
    [B('4', () => pushDigit('4')), B('5', () => pushDigit('5')), B('6', () => pushDigit('6')), B('−', () => pushOp('−'), true)],
    [B('1', () => pushDigit('1')), B('2', () => pushDigit('2')), B('3', () => pushDigit('3')), B('+', () => pushOp('+'), true)],
    [B('0', () => pushDigit('0'), false, true), B('.', () => pushDigit('.')), B('=', equals, true)],
  ];

  return (
    <div 
      style={{ 
        background: 'linear-gradient(145deg, #0f172a, #1e1b4b)', 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column', 
        padding: '20px', 
        gap: '12px', 
        userSelect: 'none',
        justifyContent: 'center'
      }}
    >
      {/* Display */}
      <div 
        style={{ 
          textAlign: 'right', 
          padding: '12px 8px', 
          flex: '1 1 auto',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          minHeight: '100px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          marginBottom: '10px'
        }}
      >
        <div style={{ color: 'var(--text-muted)', fontSize: '13px', minHeight: '18px', letterSpacing: '0.5px' }}>{expr}</div>
        <div 
          style={{ 
            color: '#fff', 
            fontSize: display.length > 9 ? '32px' : '48px', 
            fontWeight: 300, 
            lineHeight: 1.1,
            marginTop: '8px',
            fontFamily: 'system-ui',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {display}
        </div>
      </div>

      {/* Buttons Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: '0 0 auto' }}>
        {rows.map((row, ri) => (
          <div key={ri} style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            {row.map(btn => {
              const bg = btn.isOp 
                ? 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))' 
                : btn.label === 'AC' || btn.label === '±' || btn.label === '%'
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(255, 255, 255, 0.04)';
              const border = btn.isOp
                ? 'none'
                : '1px solid rgba(255, 255, 255, 0.05)';
              const color = btn.label === 'AC' || btn.label === '±' || btn.label === '%'
                ? 'var(--accent-secondary)'
                : '#fff';

              return (
                <button 
                  key={btn.label} 
                  onClick={btn.action} 
                  style={{
                    background: bg, 
                    border: border,
                    color: color,
                    fontSize: '20px', 
                    fontWeight: 500, 
                    borderRadius: '16px',
                    width: btn.wide ? '146px' : '68px', 
                    height: '64px', 
                    cursor: 'pointer',
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: btn.wide ? 'flex-start' : 'center',
                    paddingLeft: btn.wide ? '24px' : '0',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                    backdropFilter: 'blur(10px)',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.3)';
                    if (btn.isOp) {
                      e.currentTarget.style.filter = 'brightness(1.1)';
                    } else {
                      e.currentTarget.style.background = btn.label === 'AC' || btn.label === '±' || btn.label === '%'
                        ? 'rgba(255, 255, 255, 0.14)'
                        : 'rgba(255, 255, 255, 0.08)';
                    }
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
                    e.currentTarget.style.filter = 'none';
                    e.currentTarget.style.background = bg;
                  }}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
