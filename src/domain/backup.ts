import type { CollectionName, RepositoryCollections } from './schemas';

export const BACKUP_FORMAT = 'fui-backup' as const;
export const BACKUP_VERSION = 1 as const;

export const BACKUP_COLLECTIONS: CollectionName[] = [
  'shows', 'artists', 'venues', 'events', 'goals', 'companions',
  'genres', 'eventTypes', 'retrospectiveConfigs', 'preferences',
];

export type BackupData = { [K in CollectionName]: RepositoryCollections[K][] };

export interface FuiBackup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  app: 'Fui!';
  createdAt: string;
  collections: BackupData;
}

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupValidationError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateCollection(value: unknown, collection: CollectionName): boolean {
  if (!Array.isArray(value)) return false;
  return value.every((item) => isRecord(item) && typeof item.id === 'string' && item.id.length > 0);
}

export function parseBackup(input: unknown): FuiBackup {
  if (!isRecord(input)) throw new BackupValidationError('O arquivo não contém um backup válido do Fui!.');
  if (input.format !== BACKUP_FORMAT) throw new BackupValidationError('Este arquivo não foi criado pelo Fui!.');
  if (input.version !== BACKUP_VERSION) throw new BackupValidationError('A versão deste backup não é compatível com esta versão do Fui!.');
  if (!isRecord(input.collections)) throw new BackupValidationError('O backup não contém as coleções de dados.');

  const collections = input.collections;
  for (const name of BACKUP_COLLECTIONS) {
    if (!validateCollection(collections[name], name)) {
      throw new BackupValidationError(`A coleção "${name}" está ausente ou contém registros inválidos.`);
    }
  }

  return input as unknown as FuiBackup;
}

export function createBackup(collections: BackupData, createdAt = new Date().toISOString()): FuiBackup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, app: 'Fui!', createdAt, collections };
}

export function countBackupRecords(backup: FuiBackup): number {
  return BACKUP_COLLECTIONS.reduce((total, name) => total + backup.collections[name].length, 0);
}
