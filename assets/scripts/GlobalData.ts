import {
  ITEM_CONTINUE_CARD,
  ITEM_DOUBLE_CARD,
  ITEM_HINT_CARD,
  ITEM_NO_AD_CARD,
} from './GameConst';
import { PlayerDataBackup } from './PlayerDataBackup';
import { PlayerDataStore } from './PlayerDataStore';

// Item inventory shape used by the global data singleton.
export interface ItemData {
  // Number of continue cards owned by the player.
  continue_card: number;

  // Number of hint cards owned by the player.
  hint_card: number;

  // Number of double reward cards owned by the player.
  double_card: number;

  // Number of no-ad cards owned by the player.
  no_ad_card: number;
}

// Valid item key type derived from the item inventory shape.
export type ItemType = keyof ItemData;

// Global runtime data container.
export class GlobalData {
  // Singleton instance cached for the whole game runtime.
  private static instance: GlobalData | null = null;

  // Current user info returned by login/profile APIs.
  public userInfo: any = null;

  // Current user auth token.
  public token = '';

  // Current gold amount owned by the player.
  public gold = 0;

  // Current item inventory owned by the player.
  public items: ItemData = {
    // Initial continue card count.
    continue_card: 0,

    // Initial hint card count.
    hint_card: 0,

    // Initial double card count.
    double_card: 0,

    // Initial no-ad card count.
    no_ad_card: 0,
  };

  // Daily purchase records keyed by date and item type.
  public dailyPurchaseLimits: Record<string, Record<string, number>> = {};

  // Skin ids owned by the player.
  public ownedSkins: string[] = [];

  // Last selected skin id.
  public selectedSkin = '';

  // Private constructor prevents direct external instantiation.
  private constructor() {}

  // Get the singleton instance.
  public static getInstance(): GlobalData {
    // Create the singleton lazily on first access.
    if (GlobalData.instance === null) {
      // Store the created instance for later reuse.
      GlobalData.instance = new GlobalData();
    }

    // Return the shared singleton instance.
    return GlobalData.instance;
  }

  // Update player gold by a delta value and print the result.
  public updateGold(delta: number): void {
    // Save the previous gold value for logging.
    const oldGold = this.gold;

    // Apply the delta to the current gold amount.
    this.gold += delta;

    // Persist the local-first player data immediately.
    this.persistPlayerData();

    // Print a clear update log for debugging.
    console.log(`[GlobalData] gold updated: ${oldGold} -> ${this.gold}, delta: ${delta}`);
  }

  // Update an item count by item type and delta value, then print the result.
  public updateItem(itemType: string, delta: number): void {
    // Validate the item type before changing inventory data.
    if (!this.isValidItemType(itemType)) {
      // Print a warning when the item type is unknown.
      console.warn(`[GlobalData] invalid item type: ${itemType}`);

      // Stop the update when the item type is invalid.
      return;
    }

    // Save the previous item count for logging.
    const oldCount = this.items[itemType];

    // Apply the delta to the selected item count.
    this.items[itemType] += delta;

    // Persist the local-first player data immediately.
    this.persistPlayerData();

    // Print a clear update log for debugging.
    console.log(`[GlobalData] item updated: ${itemType}, ${oldCount} -> ${this.items[itemType]}, delta: ${delta}`);
  }

  // Update the daily purchase count for a shop item and persist it locally.
  public updateDailyPurchase(itemType: string, delta: number, dateKey: string = this.getTodayKey()): void {
    const records = this.dailyPurchaseLimits[dateKey] || {};
    const oldCount = records[itemType] || 0;

    records[itemType] = Math.max(0, oldCount + delta);
    this.dailyPurchaseLimits[dateKey] = records;
    this.persistPlayerData();

    console.log(`[GlobalData] daily purchase updated: ${dateKey}/${itemType}, ${oldCount} -> ${records[itemType]}, delta: ${delta}`);
  }

  // Add an owned skin id if it is not already owned.
  public addOwnedSkin(skinId: string): void {
    if (!skinId || this.ownedSkins.includes(skinId)) {
      return;
    }

    this.ownedSkins.push(skinId);
    this.persistPlayerData();

    console.log(`[GlobalData] skin owned: ${skinId}`);
  }

  // Select a skin and persist the choice locally.
  public selectSkin(skinId: string): void {
    if (!skinId) {
      return;
    }

    this.selectedSkin = skinId;
    this.persistPlayerData();

    console.log(`[GlobalData] skin selected: ${skinId}`);
  }

  // Load player-owned data from local storage into memory.
  public loadLocalPlayerData(): boolean {
    const snapshot = PlayerDataStore.getInstance().load();
    if (!snapshot) {
      return false;
    }

    this.applyPlayerData(snapshot.data);
    return true;
  }

  // Apply a player data payload to the runtime singleton.
  public applyPlayerData(data: Partial<PlayerDataStoreData>): void {
    this.gold = typeof data.gold === 'number' ? data.gold : this.gold;
    this.items = {
      ...this.items,
      ...(data.items || {}),
    };
    this.dailyPurchaseLimits = data.dailyPurchaseLimits || this.dailyPurchaseLimits;
    this.ownedSkins = Array.isArray(data.ownedSkins) ? data.ownedSkins : this.ownedSkins;
    this.selectedSkin = typeof data.selectedSkin === 'string' ? data.selectedSkin : this.selectedSkin;
  }

  // Export the runtime singleton as local-first player data.
  public toPlayerData(): PlayerDataStoreData {
    return {
      gold: this.gold,
      items: { ...this.items },
      dailyPurchaseLimits: this.dailyPurchaseLimits,
      ownedSkins: [...this.ownedSkins],
      selectedSkin: this.selectedSkin,
    };
  }

  // Persist local data and request a best-effort server backup.
  public persistPlayerData(): void {
    const snapshot = PlayerDataStore.getInstance().save(this.toPlayerData());
    void PlayerDataBackup.getInstance().sync(snapshot);
  }

  // Check whether a string is a supported item type.
  private isValidItemType(itemType: string): itemType is ItemType {
    // Compare against all item constants declared in GameConst.
    return (
      itemType === ITEM_CONTINUE_CARD ||
      itemType === ITEM_HINT_CARD ||
      itemType === ITEM_DOUBLE_CARD ||
      itemType === ITEM_NO_AD_CARD
    );
  }

  // Build a local yyyyMMdd date key for daily player-owned records.
  private getTodayKey(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = `${now.getMonth() + 1}`.padStart(2, '0');
    const day = `${now.getDate()}`.padStart(2, '0');

    return `${year}${month}${day}`;
  }
}

export interface PlayerDataStoreData {
  gold: number;
  items: ItemData;
  dailyPurchaseLimits: Record<string, Record<string, number>>;
  ownedSkins: string[];
  selectedSkin: string;
}
