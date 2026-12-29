import { describe, expect, it } from 'vitest';
import { countUniqueArtists, getDurationMinutes, rankByCount } from '../src/domain/calculations';

describe('domain calculations', () => {
  it('calculates duration when an event ends after midnight', () => {
    expect(getDurationMinutes('2026-12-28T22:30:00', '2026-12-28T01:15:00')).toBe(165);
  });
  it('returns zero when a timestamp is invalid', () => {
    expect(getDurationMinutes('invalid', '2026-12-28T01:15:00')).toBe(0);
  });
  it('counts distinct artists across shows', () => {
    expect(countUniqueArtists([{ artistIds: ['a', 'b'] }, { artistIds: ['b', 'c'] }] as never)).toBe(3);
  });
  it('ranks values by frequency and then alphabetically', () => {
    expect(rankByCount(['Rock', 'Pop', 'Rock', 'Pop', 'Jazz'])).toEqual([
      { value: 'Pop', count: 2 }, { value: 'Rock', count: 2 }, { value: 'Jazz', count: 1 },
    ]);
  });
});
