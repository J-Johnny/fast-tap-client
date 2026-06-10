import { sys } from 'cc';
import type { PlayerDataStoreData } from './GlobalData';

export interface PlayerDataSnapshot {
  version: number;
  updatedAt: number;
  data: PlayerDataStoreData;
}

export class PlayerDataStore {
  private static instance: PlayerDataStore | null = null;

  private readonly storageKey = 'fast_tap_player_data_v1';

  private constructor() {}

  public static getInstance(): PlayerDataStore {
    if (PlayerDataStore.instance === null) {
      PlayerDataStore.instance = new PlayerDataStore();
    }

    return PlayerDataStore.instance;
  }

  public load(): PlayerDataSnapshot | null {
    const raw = sys.localStorage.getItem(this.storageKey);
    if (!raw) {
      return null;
    }

    try {
      const snapshot = JSON.parse(raw) as PlayerDataSnapshot;
      if (!snapshot || snapshot.version !== 1 || !snapshot.data) {
        return null;
      }

      return snapshot;
    } catch (error) {
      console.warn('[PlayerDataStore] invalid local player data', error);
      return null;
    }
  }

  public save(data: PlayerDataStoreData): PlayerDataSnapshot {
    const snapshot: PlayerDataSnapshot = {
      version: 1,
      updatedAt: Date.now(),
      data,
    };

    sys.localStorage.setItem(this.storageKey, JSON.stringify(snapshot));
    return snapshot;
  }

  public clear(): void {
    sys.localStorage.removeItem(this.storageKey);
  }
}
