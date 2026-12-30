import { fuiRepository } from './indexedDbRepo';
import {
  BACKUP_COLLECTIONS,
  createBackup,
  parseBackup,
  type BackupData,
  type FuiBackup,
} from '@/domain/backup';
import type { CollectionName } from '@/domain/schemas';

export type RestoreMode = 'merge' | 'replace';

export async function createLocalBackup(): Promise<FuiBackup> {
  const entries = await Promise.all(BACKUP_COLLECTIONS.map(async (name) => [name, await fuiRepository.getAll(name)] as const));
  const collections = Object.fromEntries(entries) as BackupData;
  return createBackup(collections);
}

export async function restoreLocalBackup(backupInput: unknown, mode: RestoreMode): Promise<number> {
  const backup = parseBackup(backupInput);
  const previous = await Promise.all(BACKUP_COLLECTIONS.map(async (name) => [name, await fuiRepository.getAll(name)] as const));

  try {
    for (const name of BACKUP_COLLECTIONS) {
      const records = backup.collections[name] as never[];
      if (mode === 'replace') await fuiRepository.clear(name);
      if (records.length) await fuiRepository.bulkPut(name, records as never);
    }
  } catch (error) {
    for (const [name, records] of previous) {
      await fuiRepository.clear(name as CollectionName);
      if (records.length) await fuiRepository.bulkPut(name as CollectionName, records as never[]);
    }
    throw error;
  }

  return BACKUP_COLLECTIONS.reduce((total, name) => total + backup.collections[name].length, 0);
}

export function downloadBackupFile(backup: FuiBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `fui-backup-${new Date(backup.createdAt).toISOString().slice(0, 10)}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
