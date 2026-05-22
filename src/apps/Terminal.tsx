import React, { useRef, useEffect } from 'react';
import type { AppProps } from '../types';
import { Terminal as Xterm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';

const TREE_ART = `
\x1b[32m       * *       
     *     *     
    *   *   *    
   *    |    *   
        |        
       / \\       \x1b[0m`;

export function Terminal({ kernel }: AppProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Xterm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  // Shell environment variables
  const shellState = useRef({
    cwd: '/home/user',
    inputBuffer: '',
    cmdHistory: [] as string[],
    histIdx: -1,
  });

  const getPrompt = () => `\x1b[32muser@treeos\x1b[0m:\x1b[34m${shellState.current.cwd}\x1b[0m$ `;

  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Initialize Xterm
    const term = new Xterm({
      theme: {
        background: '#0a0c10',
        foreground: '#f0f3f6',
        cursor: '#00ff88',
        selectionBackground: 'rgba(255, 255, 255, 0.15)',
        black: '#1f2428',
        red: '#f85149',
        green: '#3fb950',
        yellow: '#d29922',
        blue: '#58a6ff',
        magenta: '#bc8cff',
        cyan: '#39c5cf',
        white: '#e6edf3',
      },
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      fontSize: 13,
      cursorBlink: true,
      rows: 24,
      cols: 80,
    });

    xtermRef.current = term;

    // 2. Load FitAddon
    const fitAddon = new FitAddon();
    fitAddonRef.current = fitAddon;
    term.loadAddon(fitAddon);

    term.open(containerRef.current);
    fitAddon.fit();

    // 3. Welcome Message
    term.writeln('\x1b[1;32mWelcome to Tree OS v1.0.0 Terminal\x1b[0m');
    term.writeln('Virtual POSIX VFS environment is active.');
    term.writeln('Type \x1b[33mhelp\x1b[0m for available commands.\r\n');
    term.write(getPrompt());

    // 4. Input Listener
    const disposable = term.onData(async (data) => {
      const state = shellState.current;
      
      switch (data) {
        case '\r': // Enter
          term.write('\r\n');
          const cmdLine = state.inputBuffer.trim();
          state.inputBuffer = '';
          if (cmdLine) {
            state.cmdHistory.push(cmdLine);
            state.histIdx = -1;
            await executeCommand(cmdLine, term);
          }
          term.write(getPrompt());
          break;

        case '\u007F': // Backspace
          if (state.inputBuffer.length > 0) {
            state.inputBuffer = state.inputBuffer.slice(0, -1);
            term.write('\b \b');
          }
          break;

        case '\u0003': // Ctrl+C
          term.write('^C\r\n');
          state.inputBuffer = '';
          term.write(getPrompt());
          break;

        case '\u001b[A': // Arrow Up
          if (state.cmdHistory.length > 0) {
            const nextIdx = Math.min(state.histIdx + 1, state.cmdHistory.length - 1);
            state.histIdx = nextIdx;
            
            // Clear current line
            term.write('\r' + getPrompt() + ' '.repeat(state.inputBuffer.length) + '\r' + getPrompt());
            
            const prevCmd = state.cmdHistory[state.cmdHistory.length - 1 - nextIdx];
            state.inputBuffer = prevCmd;
            term.write(prevCmd);
          }
          break;

        case '\u001b[B': // Arrow Down
          const nextIdx = state.histIdx - 1;
          state.histIdx = nextIdx;
          
          // Clear current line
          term.write('\r' + getPrompt() + ' '.repeat(state.inputBuffer.length) + '\r' + getPrompt());
          
          if (nextIdx >= 0) {
            const prevCmd = state.cmdHistory[state.cmdHistory.length - 1 - nextIdx];
            state.inputBuffer = prevCmd;
            term.write(prevCmd);
          } else {
            state.inputBuffer = '';
          }
          break;

        default:
          // Ignore control sequences like Arrow Left/Right for simplicity in custom shell
          if (data.charCodeAt(0) >= 32 && data.charCodeAt(0) < 127) {
            state.inputBuffer += data;
            term.write(data);
          }
          break;
      }
    });

    // Resize Handler
    const resizeObserver = new ResizeObserver(() => {
      try {
        fitAddon.fit();
      } catch (e) {}
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      disposable.dispose();
      term.dispose();
      resizeObserver.disconnect();
    };
  }, []);

  const executeCommand = async (line: string, term: Xterm) => {
    const state = shellState.current;
    const parts = line.split(/\s+/);
    const cmd = parts[0];
    const args = parts.slice(1);

    try {
      switch (cmd) {
        case 'help':
          term.writeln('\x1b[1;36mBuilt-in POSIX Commands:\x1b[0m');
          term.writeln('  ls   [path]        List directory contents');
          term.writeln('  cd   <path>        Change working directory');
          term.writeln('  cat  <file>        View file content');
          term.writeln('  echo <text>        Print text (supports redirection: echo msg > file)');
          term.writeln('  touch <file>       Create an empty file');
          term.writeln('  mkdir <dir>        Create a directory');
          term.writeln('  rm   <file>        Remove a file or directory');
          term.writeln('  pwd                Print working directory');
          term.writeln('  whoami             Print current user');
          term.writeln('  date               Print current date and time');
          term.writeln('  ps                 List running processes');
          term.writeln('  uname              Print system details');
          term.writeln('  neofetch           Tree OS System Info overview');
          term.writeln('  clear              Clear screen');
          break;

        case 'clear':
          term.clear();
          break;

        case 'pwd':
          term.writeln(state.cwd);
          break;

        case 'whoami':
          term.writeln('user');
          break;

        case 'date':
          term.writeln(new Date().toString());
          break;

        case 'uname':
          term.writeln('TreeOS 1.0.0 WebAssembly SMP PREEMPT Chrome/V8 x86_64 WebOS');
          break;

        case 'cd': {
          const target = args[0] === '~' || !args[0] ? '/home/user' : kernel.vfs.resolve(state.cwd, args[0]);
          const stat = await kernel.vfs.stat(target);
          if (!stat) {
            term.writeln(`cd: ${args[0]}: No such file or directory`);
          } else if (stat.type !== 'dir') {
            term.writeln(`cd: ${args[0]}: Not a directory`);
          } else {
            state.cwd = target;
          }
          break;
        }

        case 'ls': {
          const dir = args[0] ? kernel.vfs.resolve(state.cwd, args[0]) : state.cwd;
          const entries = await kernel.vfs.readdirStats(dir).catch(() => []);
          
          if (entries.length === 0) {
            const check = await kernel.vfs.stat(dir);
            if (!check) {
              term.writeln(`ls: cannot access '${args[0]}': No such file or directory`);
              break;
            }
          }

          const sorted = [...entries].sort((a, b) => {
            if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
            return a.name.localeCompare(b.name);
          });

          const isLong = args.includes('-l');
          
          for (const item of sorted) {
            const color = item.type === 'dir' ? '\x1b[1;34m' : '\x1b[0m';
            if (isLong) {
              const typeChar = item.type === 'dir' ? 'd' : '-';
              const size = String(item.size).padStart(6);
              const date = new Date(item.mtime).toLocaleDateString('ja-JP', { month: '2-digit', day: '2-digit' });
              term.writeln(`${typeChar}rwxr-xr-x 1 user user ${size} ${date} ${color}${item.name}\x1b[0m`);
            } else {
              term.write(`${color}${item.name}\x1b[0m  `);
            }
          }
          if (!isLong) term.writeln('');
          break;
        }

        case 'cat': {
          if (!args[0]) {
            term.writeln('cat: missing operand');
            break;
          }
          const path = kernel.vfs.resolve(state.cwd, args[0]);
          try {
            const content = await kernel.vfs.readFile(path);
            term.writeln(content);
          } catch (e: any) {
            term.writeln(`cat: ${args[0]}: ${e.message}`);
          }
          break;
        }

        case 'touch': {
          if (!args[0]) {
            term.writeln('touch: missing operand');
            break;
          }
          const path = kernel.vfs.resolve(state.cwd, args[0]);
          await kernel.vfs.touch(path);
          break;
        }

        case 'mkdir': {
          if (!args[0]) {
            term.writeln('mkdir: missing operand');
            break;
          }
          const path = kernel.vfs.resolve(state.cwd, args[0]);
          await kernel.vfs.mkdir(path);
          break;
        }

        case 'rm': {
          if (!args[0]) {
            term.writeln('rm: missing operand');
            break;
          }
          const path = kernel.vfs.resolve(state.cwd, args[0]);
          try {
            const stat = await kernel.vfs.stat(path);
            if (!stat) {
              term.writeln(`rm: ${args[0]}: No such file or directory`);
            } else if (stat.type === 'dir') {
              await kernel.vfs.rmdir(path);
            } else {
              await kernel.vfs.unlink(path);
            }
          } catch (e: any) {
            term.writeln(`rm: ${args[0]}: ${e.message}`);
          }
          break;
        }

        case 'echo': {
          const gtIdx = args.indexOf('>');
          if (gtIdx !== -1) {
            const text = args.slice(0, gtIdx).join(' ').replace(/^['"]|['"]$/g, '');
            const file = args[gtIdx + 1];
            if (!file) {
              term.writeln('echo: missing filename after redirection >');
              break;
            }
            const path = kernel.vfs.resolve(state.cwd, file);
            await kernel.vfs.writeFile(path, text + '\n');
          } else {
            term.writeln(args.join(' ').replace(/^['"]|['"]$/g, ''));
          }
          break;
        }

        case 'ps': {
          const list = kernel.processManager.getAllProcesses();
          term.writeln('\x1b[1m  PID  COMMAND            CPU%    MEMORY\x1b[0m');
          for (const proc of list) {
            term.writeln(`  ${String(proc.pid).padStart(3)}  ${proc.name.padEnd(16)} ${proc.cpu.toFixed(1).padStart(5)}%  ${proc.mem.toFixed(1).padStart(5)} MB`);
          }
          break;
        }

        case 'neofetch': {
          const sysProcs = kernel.processManager.getAllProcesses().length;
          const hostname = await kernel.vfs.readFile('/etc/hostname').catch(() => 'treeos');
          
          const infoLines = [
            `\x1b[1;32muser@${hostname.trim()}\x1b[0m`,
            '--------------------',
            `\x1b[36mOS:\x1b[0m         Tree OS v1.0`,
            `\x1b[36mKernel:\x1b[0m     WebAssembly Kernel v1`,
            `\x1b[36mShell:\x1b[0m      TreeOS-sh`,
            `\x1b[36mWM:\x1b[0m         GlassWM`,
            `\x1b[36mTerminal:\x1b[0m   xterm.js`,
            `\x1b[36mProcesses:\x1b[0m  ${sysProcs} (total)`,
            `\x1b[36mResolution:\x1b[0m ${window.innerWidth}x${window.innerHeight}`,
            `\x1b[36mVFS:\x1b[0m        IndexedDB Store`,
          ];

          const artLines = TREE_ART.split('\n').filter(Boolean);
          const maxLines = Math.max(artLines.length, infoLines.length);

          for (let i = 0; i < maxLines; i++) {
            const art = artLines[i] || '               ';
            const info = infoLines[i] || '';
            term.writeln(`${art.padEnd(20)}${info}`);
          }
          break;
        }

        default:
          term.writeln(`${cmd}: command not found`);
          break;
      }
    } catch (e: any) {
      term.writeln(`Error: ${e.message}`);
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        background: '#0a0c10',
        padding: '6px',
        overflow: 'hidden'
      }}
    />
  );
}
