import type { CollectionName, RepositoryCollections } from '@/domain/schemas';
import type { FuiRepository } from './repository';

const DATABASE_NAME = 'fui-local-first';
const DATABASE_VERSION = 1;
const COLLECTIONS: CollectionName[] = [
  'shows', 'artists', 'venues', 'events', 'goals', 'companions', 'genres',
  'eventTypes', 'retrospectiveConfigs', 'preferences',
];

type MemoryStore = { [K in CollectionName]: Map<string, RepositoryCollections[K]> };

function createMemoryStore(): MemoryStore {
  return {
    shows: new Map(), artists: new Map(), venues: new Map(), events: new Map(),
    goals: new Map(), companions: new Map(), genres: new Map(), eventTypes: new Map(),
    retrospectiveConfigs: new Map(), preferences: new Map(),
  };
}

export class IndexedDbRepository implements FuiRepository {
  private databasePromise?: Promise<IDBDatabase>;
  private readonly memory = createMemoryStore();
  private usingMemoryFallback = false;

  get isUsingMemoryFallback(): boolean { return this.usingMemoryFallback; }

  private useMemory(): void { this.usingMemoryFallback = true; }

  private async openDatabase(): Promise<IDBDatabase> {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      throw new Error('IndexedDB is unavailable in this environment.');
    }
    if (!this.databasePromise) {
      this.databasePromise = new Promise((resolve, reject) => {
        try {
          const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
          request.onupgradeneeded = () => {
            const db = request.result;
            for (const collection of COLLECTIONS) {
              if (!db.objectStoreNames.contains(collection)) db.createObjectStore(collection, { keyPath: 'id' });
            }
          };
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB.'));
          request.onblocked = () => reject(new Error('IndexedDB upgrade was blocked.'));
        } catch (error) { reject(error); }
      });
    }
    return this.databasePromise;
  }

  private async run<T>(operation: (db: IDBDatabase) => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
    if (this.usingMemoryFallback) return fallback();
    try {
      const db = await this.openDatabase();
      return await operation(db);
    } catch {
      this.useMemory();
      return fallback();
    }
  }

  async get<K extends CollectionName>(collection: K, id: string): Promise<RepositoryCollections[K] | undefined> {
    return this.run(
      (db) => new Promise((resolve, reject) => {
        try {
          const request = db.transaction(collection, 'readonly').objectStore(collection).get(id);
          request.onsuccess = () => resolve(request.result as RepositoryCollections[K] | undefined);
          request.onerror = () => reject(request.error);
        } catch (error) { reject(error); }
      }),
      () => this.memory[collection].get(id),
    );
  }

  async getAll<K extends CollectionName>(collection: K): Promise<RepositoryCollections[K][]> {
    return this.run(
      (db) => new Promise((resolve, reject) => {
        try {
          const request = db.transaction(collection, 'readonly').objectStore(collection).getAll();
          request.onsuccess = () => resolve(request.result as RepositoryCollections[K][]);
          request.onerror = () => reject(request.error);
        } catch (error) { reject(error); }
      }),
      () => [...this.memory[collection].values()],
    );
  }

  async put<K extends CollectionName>(collection: K, value: RepositoryCollections[K]): Promise<void> {
    return this.run(
      (db) => new Promise((resolve, reject) => {
        try {
          const request = db.transaction(collection, 'readwrite').objectStore(collection).put(value);
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        } catch (error) { reject(error); }
      }),
      () => { const id = (value as { id: string }).id; this.memory[collection].set(id, value); },
    );
  }

  async bulkPut<K extends CollectionName>(collection: K, values: RepositoryCollections[K][]): Promise<void> {
    return this.run(
      (db) => new Promise((resolve, reject) => {
        try {
          const transaction = db.transaction(collection, 'readwrite');
          const store = transaction.objectStore(collection);
          for (const value of values) store.put(value);
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
          transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted.'));
        } catch (error) { reject(error); }
      }),
      () => { for (const value of values) this.memory[collection].set((value as { id: string }).id, value); },
    );
  }

  async delete<K extends CollectionName>(collection: K, id: string): Promise<void> {
    return this.run(
      (db) => new Promise((resolve, reject) => {
        try {
          const request = db.transaction(collection, 'readwrite').objectStore(collection).delete(id);
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        } catch (error) { reject(error); }
      }),
      () => { this.memory[collection].delete(id); },
    );
  }

  async clear<K extends CollectionName>(collection: K): Promise<void> {
    return this.run(
      (db) => new Promise((resolve, reject) => {
        try {
          const request = db.transaction(collection, 'readwrite').objectStore(collection).clear();
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        } catch (error) { reject(error); }
      }),
      () => { this.memory[collection].clear(); },
    );
  }
}

export const fuiRepository = new IndexedDbRepository();
