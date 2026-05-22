import { get, set, del, keys } from 'idb-keyval';
import type { EventBus } from './EventBus';

export class SettingsManager {
  private events: EventBus;
  private cache: Map<string, any> = new Map();

  constructor(events: EventBus) {
    this.events = events;
  }

  async init(): Promise<void> {
    // Warm up the cache with all persisted settings
    try {
      const allKeys = await keys();
      for (const key of allKeys) {
        if (typeof key === 'string' && key.startsWith('tree_settings:')) {
          const value = await get(key);
          const configKey = key.replace('tree_settings:', '');
          this.cache.set(configKey, value);
        }
      }
      
      // Set defaults if not set
      if (!this.has('wallpaper_index')) {
        await this.set('wallpaper_index', 0);
      }
      if (!this.has('theme')) {
        await this.set('theme', 'dark');
      }
      if (!this.has('font_size')) {
        await this.set('font_size', 14);
      }
      console.log('[Settings] Initialized settings cache with', this.cache.size, 'keys');
    } catch (e) {
      console.error('[Settings] Failed to initialize settings', e);
    }
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  get<T>(key: string, defaultValue?: T): T {
    if (this.cache.has(key)) {
      return this.cache.get(key) as T;
    }
    return defaultValue as T;
  }

  async set(key: string, value: any): Promise<void> {
    this.cache.set(key, value);
    try {
      await set(`tree_settings:${key}`, value);
    } catch (e) {
      console.error('[Settings] Failed to save setting', key, e);
    }
    
    // Notify system of changes if necessary
    if (key === 'wallpaper_index') {
      this.events.emit('system:wallpaper', { index: value });
    }
    
    this.events.emit('vfs:change', { path: `/etc/settings/${key}`, op: 'write' });
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
    try {
      await del(`tree_settings:${key}`);
    } catch (e) {
      console.error('[Settings] Failed to delete setting', key, e);
    }
    this.events.emit('vfs:change', { path: `/etc/settings/${key}`, op: 'unlink' });
  }
}
