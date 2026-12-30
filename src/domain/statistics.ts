
import type { EventExperience, Goal, Show } from './schemas';

export type MonthlyCount = {
  month: number;
  label: string;
  count: number;
};

export type RankedValue = {
  value: string;
  count: number;
};

export interface AnnualStatistics {
  year: number;
  totalExperiences: number;
  shows: number;
  events: number;
  averageRating: number | null;
  ratedExperiences: number;
  totalSpentInCents: number;
  paidTickets: number;
  freeTickets: number;
  monthly: MonthlyCount[];
  genres: RankedValue[];
  artists: RankedValue[];
  cities: RankedValue[];
  achievedGoals: number;
  totalGoals: number;
  highlights: Array<{
    title: string;
    date: string;
    city: string;
    rating?: 1 | 2 | 3 | 4 | 5;
  }>;
}

const MONTHS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function rank(values: string[]): RankedValue[] {
  const counts = new Map<string, number>();

  values
    .map((value) => value.trim())
    .filter(Boolean)
    .forEach((value) => {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    });

  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.value.localeCompare(b.value, 'pt-BR'),
    );
}

export function calculateAnnualStatistics(
  year: number,
  shows: Show[],
  events: EventExperience[],
  goals: Goal[],
): AnnualStatistics {
  const annualShows = shows.filter(
    (show) => new Date(show.startsAt).getFullYear() === year,
  );

  const annualEvents = events.filter(
    (event) => new Date(event.startsAt).getFullYear() === year,
  );

  const experiences = [
    ...annualShows.map((show) => ({
      title: show.title,
      startsAt: show.startsAt,
      city: show.city,
      rating: show.rating,
      genres: show.genres,
      artistIds: show.artistIds,
      ticket: show.ticket,
    })),

    ...annualEvents.map((event) => ({
      title: event.title,
      startsAt: event.startsAt,
      city: event.city,
      rating: event.rating,
      genres: [],
      artistIds: [],
      ticket: event.ticket,
    })),
  ].sort(
    (a, b) =>
      new Date(a.startsAt).getTime() -
      new Date(b.startsAt).getTime(),
  );

  const ratings = experiences
    .map((item) => item.rating)
    .filter(
      (rating): rating is 1 | 2 | 3 | 4 | 5 =>
        typeof rating === 'number',
    );

  const monthly = MONTHS.map((label, index) => ({
    month: index + 1,
    label,
    count: experiences.filter(
      (item) =>
        new Date(item.startsAt).getMonth() === index,
    ).length,
  }));

  const annualGoals = goals.filter((goal) => {
    const date = goal.achievedAt ?? goal.createdAt;
    return new Date(date).getFullYear() === year;
  });

  const paid = experiences.filter(
    (item) => item.ticket?.payment === 'paid',
  );

  const ratedExperiences = experiences.filter(
    (item) => typeof item.rating === 'number',
  );

  const highlightPool = ratedExperiences.length
    ? ratedExperiences
    : experiences;

  const highlights = [...highlightPool]
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 3)
    .map((item) => ({
      title: item.title,
      date: item.startsAt,
      city: item.city,
      ...(item.rating
        ? { rating: item.rating }
        : {}),
    }));

  return {
    year,

    totalExperiences: experiences.length,
    shows: annualShows.length,
    events: annualEvents.length,

    averageRating: ratings.length
      ? Number(
          (
            ratings.reduce((sum, rating) => sum + rating, 0) /
            ratings.length
          ).toFixed(1),
        )
      : null,

    ratedExperiences: ratings.length,

    totalSpentInCents: paid.reduce(
      (sum, item) =>
        sum + (item.ticket?.amountInCents ?? 0),
      0,
    ),

    paidTickets: paid.length,

    freeTickets: experiences.filter(
      (item) => item.ticket?.payment === 'free',
    ).length,

    monthly,

    // Eventos não são contabilizados como gêneros.
    genres: rank(
      annualShows.flatMap((show) => show.genres),
    ),

    artists: rank(
      annualShows.flatMap((show) => show.artistIds),
    ),

    cities: rank(
      experiences.map((item) => item.city),
    ),

    achievedGoals: annualGoals.filter(
      (goal) => goal.achieved,
    ).length,

    totalGoals: annualGoals.length,

    highlights,
  };
}

export function formatCurrencyFromCents(
  amountInCents: number,
): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amountInCents / 100);
}
