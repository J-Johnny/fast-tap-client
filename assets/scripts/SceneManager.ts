import { director } from 'cc';

export const SceneName = {
  LOADING: 'Loading',
  MAIN: 'Main',
  GAME1: 'Game1',
  GAME2: 'Game2',
  SHOP: 'Shop',
  RANK: 'Rank',
  ACTIVITY: 'Activity',
  MORE: 'More',
} as const;

export type SceneNameValue = typeof SceneName[keyof typeof SceneName];

type ProgressCallback = (finished: number, total: number) => void;

type LoadSceneCompleteCallback = (error: Error | null, scene?: unknown) => void;

type PreloadSceneProgressCallback = (finished: number, total: number, item?: unknown) => void;

type PreloadSceneCompleteCallback = (error: Error | null) => void;

export class SceneManager {
  private static instance: SceneManager | null = null;

  private loadingSceneName = '';

  private constructor() {}

  public static getInstance(): SceneManager {
    if (SceneManager.instance === null) {
      SceneManager.instance = new SceneManager();
    }

    return SceneManager.instance;
  }

  public async loadScene(sceneName: string, onProgress?: ProgressCallback): Promise<void> {
    if (this.loadingSceneName === sceneName) {
      return Promise.reject(new Error(`Scene is already loading: ${sceneName}`));
    }

    this.loadingSceneName = sceneName;

    try {
      await this.preloadScene(sceneName, onProgress);
      await this.loadSceneByDirector(sceneName);
    } finally {
      this.loadingSceneName = '';
    }
  }

  public switchToLoading(): Promise<void> {
    return this.loadScene(SceneName.LOADING);
  }

  public switchToMain(): Promise<void> {
    return this.loadScene(SceneName.MAIN);
  }

  public switchToGame1(): Promise<void> {
    return this.loadScene(SceneName.GAME1);
  }

  public switchToGame2(): Promise<void> {
    return this.loadScene(SceneName.GAME2);
  }

  public switchToShop(): Promise<void> {
    return this.loadScene(SceneName.SHOP);
  }

  public switchToRank(): Promise<void> {
    return this.loadScene(SceneName.RANK);
  }

  public switchToActivity(): Promise<void> {
    return this.loadScene(SceneName.ACTIVITY);
  }

  public switchToMore(): Promise<void> {
    return this.loadScene(SceneName.MORE);
  }

  public async preloadScenes(sceneNames: string[]): Promise<void> {
    for (const sceneName of sceneNames) {
      await this.preloadScene(sceneName);
    }
  }

  private preloadScene(sceneName: string, onProgress?: ProgressCallback): Promise<void> {
    return new Promise((resolve, reject) => {
      const progressCallback: PreloadSceneProgressCallback = (finished, total) => {
        if (onProgress) {
          onProgress(finished, total);
        }
      };

      const completeCallback: PreloadSceneCompleteCallback = (error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      };

      director.preloadScene(sceneName, progressCallback, completeCallback);
    });
  }

  private loadSceneByDirector(sceneName: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const completeCallback: LoadSceneCompleteCallback = (error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      };

      director.loadScene(sceneName, completeCallback);
    });
  }
}
