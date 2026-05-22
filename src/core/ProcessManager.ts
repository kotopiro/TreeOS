import type { OSProcess } from '../types';
import type { EventBus } from './EventBus';

export class ProcessManager {
  private processes = new Map<number, OSProcess & { parentPid?: number; children: number[] }>();
  private pidCounter = 1;
  private events: EventBus;

  constructor(events: EventBus) {
    this.events = events;
  }

  spawn(name: string, appId: string, parentPid?: number): number {
    const pid = this.pidCounter++;
    const cpu = Math.random() * 5 + 0.1;
    const mem = Math.random() * 40 + 10;
    
    const processData = {
      pid,
      name,
      appId,
      startTime: Date.now(),
      cpu,
      mem,
      parentPid,
      children: []
    };

    this.processes.set(pid, processData);

    if (parentPid && this.processes.has(parentPid)) {
      const parent = this.processes.get(parentPid)!;
      parent.children.push(pid);
    }

    console.log(`[ProcessManager] Spawned ${name} (PID: ${pid}, Parent: ${parentPid ?? 'none'})`);
    return pid;
  }

  kill(pid: number, signal: 'SIGTERM' | 'SIGKILL' = 'SIGTERM'): boolean {
    const proc = this.processes.get(pid);
    if (!proc) return false;

    console.log(`[ProcessManager] Killing PID ${pid} (${proc.name}) with signal ${signal}`);

    // Recursively kill children
    const childrenToKill = [...proc.children];
    for (const childPid of childrenToKill) {
      this.kill(childPid, signal);
    }

    // Remove from parent's children list
    if (proc.parentPid && this.processes.has(proc.parentPid)) {
      const parent = this.processes.get(proc.parentPid)!;
      parent.children = parent.children.filter(id => id !== pid);
    }

    this.processes.delete(pid);
    
    // If it's a window app, close its window
    this.events.emit('window:close', { windowId: `win-${pid}` });
    return true;
  }

  getProcess(pid: number): OSProcess | undefined {
    return this.processes.get(pid);
  }

  getAllProcesses(): OSProcess[] {
    return Array.from(this.processes.values()).map(({ pid, name, appId, startTime, cpu, mem }) => ({
      pid,
      name,
      appId,
      startTime,
      cpu,
      mem
    }));
  }

  tick(): void {
    for (const [, proc] of this.processes) {
      // Simulate CPU fluctuation
      proc.cpu = Math.max(0.1, Math.min(100, proc.cpu + (Math.random() - 0.5) * 2));
      // Simulate slight memory fluctuation
      proc.mem = Math.max(5, proc.mem + (Math.random() - 0.5) * 0.5);
    }
  }
}
