import { API_BASE_URL } from './GameConst';
import { Network } from './Network';
import type { PlayerDataSnapshot } from './PlayerDataStore';

interface BackupResponse {
  snapshot?: PlayerDataSnapshot;
}

export class PlayerDataBackup {
  private static instance: PlayerDataBackup | null = null;

  private pendingSnapshot: PlayerDataSnapshot | null = null;

  private syncTimer: number | null = null;

  private constructor() {}

  public static getInstance(): PlayerDataBackup {
    if (PlayerDataBackup.instance === null) {
      PlayerDataBackup.instance = new PlayerDataBackup();
    }

    return PlayerDataBackup.instance;
  }

  public async fetch(): Promise<PlayerDataSnapshot | null> {
    const response = (await Network.getInstance().get(`${API_BASE_URL}/api/player-data`)) as BackupResponse | PlayerDataSnapshot | null;
    return this.normalizeBackupResponse(response);
  }

  public sync(snapshot: PlayerDataSnapshot): void {
    this.pendingSnapshot = snapshot;

    if (this.syncTimer !== null) {
      return;
    }

    this.syncTimer = globalThis.setTimeout(() => {
      this.syncTimer = null;
      void this.flush();
    }, 800) as unknown as number;
  }

  public async flush(): Promise<void> {
    const snapshot = this.pendingSnapshot;
    if (!snapshot) {
      return;
    }

    this.pendingSnapshot = null;

    try {
      await Network.getInstance().put(`${API_BASE_URL}/api/player-data`, {
        snapshot,
      });
    } catch (error) {
      console.warn('[PlayerDataBackup] sync backup failed', error);
      this.pendingSnapshot = snapshot;
    }
  }

  private normalizeBackupResponse(response: BackupResponse | PlayerDataSnapshot | null): PlayerDataSnapshot | null {
    if (!response) {
      return null;
    }

    if (this.isBackupResponse(response)) {
      return response.snapshot || null;
    }

    return response;
  }

  private isBackupResponse(response: BackupResponse | PlayerDataSnapshot): response is BackupResponse {
    return 'snapshot' in response;
  }
}
