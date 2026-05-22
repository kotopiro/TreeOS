import { VirtualFileSystem } from './VFS';
import { EventBus } from './EventBus';
import { ProcessManager } from './ProcessManager';
import { SettingsManager } from './Settings';
import type { OSProcess, AppManifest, AppFactory } from '../types';

export class KernelSystem {
  public readonly vfs: VirtualFileSystem;
  public readonly events: EventBus;
  public readonly processManager: ProcessManager;
  public readonly settings: SettingsManager;
  private appRegistry: Map<string, { manifest: AppManifest; factory: AppFactory }> = new Map();

  constructor() {
    this.events = new EventBus();
    this.vfs = new VirtualFileSystem(this.events);
    this.processManager = new ProcessManager(this.events);
    this.settings = new SettingsManager(this.events);
  }

  async boot(): Promise<void> {
    console.log('[Kernel] Booting Tree OS...');
    await this.vfs.init();
    await this.settings.init();

    // Simulated system processes spawned via ProcessManager
    this.processManager.spawn('kernel-idle',    'kernel');
    this.processManager.spawn('vfs-daemon',     'system');
    this.processManager.spawn('event-broker',   'system');
    this.processManager.spawn('desktop-shell',  'system');

    // Expose global TreeAPI and backward-compatible AnuraAPI
    const api = {
      vfs: this.vfs,
      events: this.events,
      settings: this.settings,
      createProcess: (name: string, appId: string) => this.processManager.spawn(name, appId),
      killProcess: (pid: number) => this.processManager.kill(pid),
      getProcesses: () => this.processManager.getAllProcesses(),
      openApp: (appId: string, args?: Record<string, string>) =>
        this.events.emit('window:open', { appId, args }),
    };

    (window as any).TreeAPI = api;
    (window as any).AnuraAPI = api; // for potential compatibility with original AnuraOS structure

    console.log('[Kernel] Boot complete. Process table initialized.');
  }

  registerApp(manifest: AppManifest, factory: AppFactory): void {
    this.appRegistry.set(manifest.id, { manifest, factory });
  }

  getApps(): AppManifest[] {
    return Array.from(this.appRegistry.values()).map(e => e.manifest);
  }

  getApp(id: string): { manifest: AppManifest; factory: AppFactory } | undefined {
    return this.appRegistry.get(id);
  }

  tickProcesses(): void {
    this.processManager.tick();
  }
}
