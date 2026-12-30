export type EntityId = string;
export type ISODate = string;
export type EventKind = 'music' | 'theater' | 'musical' | 'comedy' | 'cinema' | 'exhibition' | 'sports' | 'other';
export type TicketPayment = 'paid' | 'free';
export type TicketCardModel = 'pill' | 'poster' | 'classic' | 'horizontal' | 'polaroid' | 'neon' | 'retro' | 'vip';
export type ImageFit = 'cover' | 'contain';
export type ImageFocus = 'top' | 'center' | 'bottom';

export interface Artist {
  id: EntityId;
  name: string;
  normalizedName: string;
  genres: string[];
  bio?: string;
  photo?: MediaReference;
  links: { spotify?: string; instagram?: string; youtube?: string; website?: string };
  mostListenedSong?: { name: string; spotifyUrl?: string };
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface Venue {
  id: EntityId;
  name: string;
  normalizedName: string;
  city: string;
  state?: string;
  country: string;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface Ticket {
  payment: TicketPayment;
  amountInCents?: number;
  sector?: string;
  attachment?: MediaReference;
  externalUrl?: string;
}

export interface MediaReference {
  id: EntityId;
  kind: 'image' | 'video' | 'document';
  name: string;
  mimeType: string;
  sizeBytes: number;
  storage: 'inline' | 'external' | 'cloud';
  dataUrl?: string;
  externalUrl?: string;
  createdAt: ISODate;
}

export interface Show {
  id: EntityId;
  title: string;
  artistIds: EntityId[];
  venueId: EntityId;
  city: string;
  country: string;
  startsAt: ISODate;
  endsAt?: ISODate;
  eventType: string;
  festivalName?: string;
  tourName?: string;
  genres: string[];
  specialParticipation?: { enabled: boolean; participants: string[] };
  ticket?: Ticket;
  companionNames: string[];
  cover?: MediaReference;
  gallery: MediaReference[];
  rating?: 1 | 2 | 3 | 4 | 5;
  favoriteSongs: string[];
  setlist: string[];
  personalNotes?: string;
  cardModel: TicketCardModel;
  imageFit: ImageFit;
  imageFocus: ImageFocus;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface EventExperience {
  id: EntityId;
  title: string;
  kind: Exclude<EventKind, 'music'>;
  venueId?: EntityId;
  city: string;
  country: string;
  startsAt: ISODate;
  endsAt?: ISODate;
  castOrPerformers: string[];
  ticket?: Ticket;
  cover?: MediaReference;
  gallery: MediaReference[];
  rating?: 1 | 2 | 3 | 4 | 5;
  personalNotes?: string;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface Goal {
  id: EntityId;
  name: string;
  kind: EventKind;
  when?: string;
  achieved: boolean;
  achievedAt?: ISODate;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface RetrospectiveConfig {
  id: EntityId;
  year: number;
  cover?: MediaReference;
  coverFit: ImageFit;
  coverFocus: ImageFocus;
  showMonthlyChart: boolean;
  showAverageRating: boolean;
  showFavoriteGenre: boolean;
  showSpending?: boolean;
  showArtists?: boolean;
  showCities?: boolean;
  showGoals?: boolean;
  title?: string;
  intro?: string;
  updatedAt: ISODate;
}

export interface UserPreferences {
  id: EntityId;
  theme: 'dark' | 'light';
  preferredCardModel: TicketCardModel;
  updatedAt: ISODate;
}

export interface Companion {
  id: EntityId;
  name: string;
  normalizedName: string;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface Genre {
  id: EntityId;
  name: string;
  normalizedName: string;
  createdAt: ISODate;
}

export interface EventType {
  id: EntityId;
  name: string;
  normalizedName: string;
  createdAt: ISODate;
}

export interface RepositoryCollections {
  shows: Show;
  artists: Artist;
  venues: Venue;
  events: EventExperience;
  goals: Goal;
  companions: Companion;
  genres: Genre;
  eventTypes: EventType;
  retrospectiveConfigs: RetrospectiveConfig;
  preferences: UserPreferences;
}

export type CollectionName = keyof RepositoryCollections;
