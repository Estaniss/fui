import { describe, expect, it } from 'vitest';
import { IndexedDbRepository } from '../src/data/indexedDbRepo';

describe('IndexedDbRepository', () => {
  it('uses an in-memory fallback when IndexedDB is unavailable', async () => {
    const repository = new IndexedDbRepository();
    const artist = {
      id: 'artist-1', name: 'Liniker', normalizedName: 'liniker', genres: ['MPB'],
      links: {}, createdAt: '2026-12-29T12:00:00.000Z', updatedAt: '2026-12-29T12:00:00.000Z',
    };
    await repository.put('artists', artist);
    expect(await repository.get('artists', artist.id)).toEqual(artist);
    expect(repository.isUsingMemoryFallback).toBe(true);
    await repository.delete('artists', artist.id);
    expect(await repository.get('artists', artist.id)).toBeUndefined();
  });

  it('supports collection reads and clearing in fallback mode', async () => {
    const repository = new IndexedDbRepository();
    await repository.put('goals', {
      id: 'goal-1', name: 'Rock in Rio', kind: 'music', achieved: false,
      createdAt: '2026-12-29T12:00:00.000Z', updatedAt: '2026-12-29T12:00:00.000Z',
    });
    expect(await repository.getAll('goals')).toHaveLength(1);
    await repository.clear('goals');
    expect(await repository.getAll('goals')).toHaveLength(0);
  });
});
