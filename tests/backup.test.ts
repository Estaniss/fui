import { describe, expect, it } from 'vitest';
import {
  BACKUP_COLLECTIONS,
  createBackup,
  countBackupRecords,
  parseBackup,
  BackupValidationError,
} from '../src/domain/backup';

function emptyCollections() {
  return Object.fromEntries(BACKUP_COLLECTIONS.map((name) => [name, []])) as never;
}

describe('Fui backup format', () => {
  it('creates and validates a versioned backup with all collections', () => {
    const collections = emptyCollections();
    const backup = createBackup(collections, '2026-12-30T12:00:00.000Z');
    expect(parseBackup(backup)).toEqual(backup);
    expect(countBackupRecords(backup)).toBe(0);
    expect(Object.keys(backup.collections)).toHaveLength(BACKUP_COLLECTIONS.length);
  });

  it('counts records across collections', () => {
    const collections = emptyCollections() as Record<string, unknown[]>;
    collections.shows = [{ id: 'show-1' }, { id: 'show-2' }];
    collections.artists = [{ id: 'artist-1' }];
    expect(countBackupRecords(createBackup(collections as never))).toBe(3);
  });

  it('rejects an unknown format and incompatible versions', () => {
    expect(() => parseBackup({ format: 'other', version: 1, collections: emptyCollections() })).toThrow(BackupValidationError);
    expect(() => parseBackup({ format: 'fui-backup', version: 99, collections: emptyCollections() })).toThrow(BackupValidationError);
  });

  it('rejects a collection containing records without IDs', () => {
    const collections = emptyCollections() as Record<string, unknown[]>;
    collections.shows = [{ title: 'Missing id' }];
    expect(() => parseBackup({ format: 'fui-backup', version: 1, collections })).toThrow('shows');
  });
});
