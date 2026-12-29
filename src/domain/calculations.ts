import type { Show } from './schemas';

export function getDurationMinutes(startsAt: string, endsAt: string): number {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  const adjustedEnd = end < start ? end + 24 * 60 * 60 * 1000 : end;
  return Math.max(0, Math.round((adjustedEnd - start) / 60_000));
}

export function getCompletedShows(shows: Show[], now = new Date()): Show[] {
  const nowTime = now.getTime();
  return shows.filter((show) => new Date(show.startsAt).getTime() <= nowTime);
}

export function countUniqueArtists(shows: Show[]): number {
  return new Set(shows.flatMap((show) => show.artistIds)).size;
}

export function rankByCount(values: string[]): Array<{ value: string; count: number }> {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'pt-BR'));
}

export function getShowDurationMinutes(show: Show): number {
  if (!show.endsAt) return 0;
  return getDurationMinutes(show.startsAt, show.endsAt);
}
