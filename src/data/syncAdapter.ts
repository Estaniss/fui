import type { FuiRepository } from './repository';

export interface SyncAdapter {
  readonly mode: 'local' | 'cloud';
  initialize(): Promise<void>;
  sync(repository: FuiRepository): Promise<{ synced: boolean; message: string }>;
}

export class LocalSyncAdapter implements SyncAdapter {
  readonly mode = 'local' as const;
  async initialize(): Promise<void> { return Promise.resolve(); }
  async sync(): Promise<{ synced: boolean; message: string }> {
    return { synced: false, message: 'Os dados permanecem salvos neste dispositivo.' };
  }
}

export class CloudSyncAdapter implements SyncAdapter {
  readonly mode = 'cloud' as const;
  async initialize(): Promise<void> {
    throw new Error('Cloud sync is not configured yet.');
  }
  async sync(): Promise<{ synced: boolean; message: string }> {
    throw new Error('Cloud sync will be implemented with the authentication and backend phase.');
  }
}

export const syncAdapter: SyncAdapter = new LocalSyncAdapter();
