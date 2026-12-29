import { describe, expect, it } from 'vitest';
import type { EventExperience, Goal, Show } from '../src/domain/schemas';
import { calculateAnnualStatistics, formatCurrencyFromCents } from '../src/domain/statistics';

const show: Show = {
  id: 'show-1', title: 'Liniker ao vivo', artistIds: ['artist-1'], venueId: 'venue-1', city: 'São Paulo', country: 'Brasil',
  startsAt: '2026-03-12T21:00:00.000Z', eventType: 'show', genres: ['MPB', 'Soul'], ticket: { payment: 'paid', amountInCents: 12500 },
  companionNames: [], gallery: [], rating: 5, favoriteSongs: [], setlist: [], cardModel: 'classic', imageFit: 'cover', imageFocus: 'center',
  createdAt: '2026-03-13T00:00:00.000Z', updatedAt: '2026-03-13T00:00:00.000Z',
};

const event: EventExperience = {
  id: 'event-1', title: 'Exposição', kind: 'exhibition', city: 'São Paulo', country: 'Brasil', startsAt: '2026-07-02T14:00:00.000Z',
  castOrPerformers: [], ticket: { payment: 'free' }, gallery: [], rating: 3,
  createdAt: '2026-07-02T14:00:00.000Z', updatedAt: '2026-07-02T14:00:00.000Z',
};

const goal: Goal = {
  id: 'goal-1', name: 'Ver um musical', kind: 'musical', when: '2026-09', achieved: true,
  achievedAt: '2026-09-18T12:00:00.000Z', createdAt: '2026-01-10T12:00:00.000Z', updatedAt: '2026-09-18T12:00:00.000Z',
};

describe('calculateAnnualStatistics', () => {
  it('aggregates experiences, ratings, spending, months and goals for the selected year', () => {
    const result = calculateAnnualStatistics(2026, [show], [event], [goal]);
    expect(result.totalExperiences).toBe(2);
    expect(result.shows).toBe(1);
    expect(result.events).toBe(1);
    expect(result.averageRating).toBe(4);
    expect(result.totalSpentInCents).toBe(12500);
    expect(result.paidTickets).toBe(1);
    expect(result.freeTickets).toBe(1);
    expect(result.monthly.find((month) => month.month === 3)?.count).toBe(1);
    expect(result.monthly.find((month) => month.month === 7)?.count).toBe(1);
    expect(result.genres[0]).toEqual({ value: 'MPB', count: 1 });
    expect(result.artists[0]).toEqual({ value: 'artist-1', count: 1 });
    expect(result.cities[0]).toEqual({ value: 'São Paulo', count: 2 });
    expect(result.achievedGoals).toBe(1);
    expect(result.totalGoals).toBe(1);
  });

  it('returns empty and null-safe values when the year has no records', () => {
    const result = calculateAnnualStatistics(2025, [show], [event], []);
    expect(result.totalExperiences).toBe(0);
    expect(result.averageRating).toBeNull();
    expect(result.totalSpentInCents).toBe(0);
    expect(result.monthly).toHaveLength(12);
    expect(result.genres).toEqual([]);
    expect(result.achievedGoals).toBe(0);
  });

  it('formats cents as Brazilian currency', () => {
    expect(formatCurrencyFromCents(12500)).toBe('R$ 125,00');
  });
});
