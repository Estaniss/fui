import type { CollectionName, EntityId, RepositoryCollections } from '@/domain/schemas';

export interface Repository<TCollections extends { [K in keyof TCollections]: { id: string } }> {
  get<K extends keyof TCollections>(collection: K, id: string): Promise<TCollections[K] | undefined>;
  getAll<K extends keyof TCollections>(collection: K): Promise<TCollections[K][]>;
  put<K extends keyof TCollections>(collection: K, value: TCollections[K]): Promise<void>;
  bulkPut<K extends keyof TCollections>(collection: K, values: TCollections[K][]): Promise<void>;
  delete<K extends keyof TCollections>(collection: K, id: string): Promise<void>;
  clear<K extends keyof TCollections>(collection: K): Promise<void>;
}

export type FuiRepository = Repository<RepositoryCollections>;
export type { CollectionName, EntityId };
