type PlatformName = 'wechat' | 'douyin';

interface MiniGamePlatform {
  login: (options: {
    success?: (res: any) => void;
    fail?: (error: any) => void;
  }) => void;
  getUserProfile?: (options: {
    desc?: string;
    success?: (res: any) => void;
    fail?: (error: any) => void;
  }) => void;
  getUserInfo?: (options: {
    withCredentials?: boolean;
    success?: (res: any) => void;
    fail?: (error: any) => void;
  }) => void;
  shareAppMessage?: (options: {
    title: string;
    imageUrl?: string;
  }) => void;
  createRewardedVideoAd?: (options: {
    adUnitId: string;
  }) => NativeRewardedVideoAd;
}

interface NativeRewardedVideoAd {
  load?: () => Promise<any>;
  show: () => Promise<any>;
  onClose?: (callback: (res: any) => void) => void;
  offClose?: (callback?: (res: any) => void) => void;
  onError?: (callback: (error: any) => void) => void;
  offError?: (callback?: (error: any) => void) => void;
  destroy?: () => void;
}

export interface RewardedVideoAdInstance {
  nativeAd: NativeRewardedVideoAd;
  show: () => Promise<any>;
  load: () => Promise<any>;
  onClose: (callback: (res: any) => void) => void;
  offClose: (callback?: (res: any) => void) => void;
  onError: (callback: (error: any) => void) => void;
  offError: (callback?: (error: any) => void) => void;
  destroy: () => void;
}

export class PlatformAdapter {
  private static instance: PlatformAdapter | null = null;

  private constructor() {}

  public static getInstance(): PlatformAdapter {
    if (PlatformAdapter.instance === null) {
      PlatformAdapter.instance = new PlatformAdapter();
    }

    return PlatformAdapter.instance;
  }

  public login(): Promise<string> {
    const platform = this.getPlatformOrNull();
    if (!platform) {
      console.warn('[PlatformAdapter] wx/tt API not found, use preview login code');
      return Promise.resolve('preview_code');
    }

    const { api } = platform;

    return new Promise((resolve, reject) => {
      api.login({
        success: (res: any) => {
          const code = res.code || res.anonymousCode || '';
          if (!code) {
            reject(new Error('Platform login did not return code'));
            return;
          }

          resolve(code);
        },
        fail: (error: any) => {
          reject(error);
        },
      });
    });
  }

  public getUserInfo(): Promise<any> {
    const platform = this.getPlatformOrNull();
    if (!platform) {
      return Promise.resolve({
        nickName: 'Preview User',
        avatarUrl: '',
      });
    }

    const { api, name } = platform;

    return new Promise((resolve, reject) => {
      if (api.getUserProfile) {
        api.getUserProfile({
          desc: 'Get player profile',
          success: (res: any) => {
            resolve(res.userInfo || res);
          },
          fail: (error: any) => {
            reject(error);
          },
        });
        return;
      }

      if (api.getUserInfo) {
        api.getUserInfo({
          withCredentials: true,
          success: (res: any) => {
            resolve(res.userInfo || res);
          },
          fail: (error: any) => {
            reject(error);
          },
        });
        return;
      }

      reject(new Error(`${name} getUserInfo API is not available`));
    });
  }

  public share(title: string, imageUrl?: string): void {
    const platform = this.getPlatformOrNull();
    if (!platform) {
      console.warn('[PlatformAdapter] share skipped in preview', title, imageUrl);
      return;
    }

    const { api, name } = platform;

    if (!api.shareAppMessage) {
      throw new Error(`${name} shareAppMessage API is not available`);
    }

    const options: { title: string; imageUrl?: string } = { title };
    if (imageUrl) {
      options.imageUrl = imageUrl;
    }

    api.shareAppMessage(options);
  }

  public createRewardedVideoAd(adUnitId: string): Promise<any> {
    const platform = this.getPlatformOrNull();
    if (!platform) {
      return Promise.resolve({
        nativeAd: null,
        show: () => Promise.resolve(),
        load: () => Promise.resolve(),
        onClose: () => undefined,
        offClose: () => undefined,
        onError: () => undefined,
        offError: () => undefined,
        destroy: () => undefined,
      });
    }

    const { api, name } = platform;

    if (!api.createRewardedVideoAd) {
      return Promise.reject(new Error(`${name} createRewardedVideoAd API is not available`));
    }

    const nativeAd = api.createRewardedVideoAd({ adUnitId });
    if (!nativeAd || typeof nativeAd.show !== 'function') {
      return Promise.reject(new Error(`${name} rewarded video ad instance is invalid`));
    }

    const wrapper: RewardedVideoAdInstance = {
      nativeAd,
      show: async (): Promise<any> => {
        try {
          return await nativeAd.show();
        } catch (error) {
          if (!nativeAd.load) {
            throw error;
          }

          await nativeAd.load();
          return nativeAd.show();
        }
      },
      load: (): Promise<any> => {
        if (!nativeAd.load) {
          return Promise.resolve();
        }

        return nativeAd.load();
      },
      onClose: (callback: (res: any) => void): void => {
        nativeAd.onClose?.(callback);
      },
      offClose: (callback?: (res: any) => void): void => {
        nativeAd.offClose?.(callback);
      },
      onError: (callback: (error: any) => void): void => {
        nativeAd.onError?.(callback);
      },
      offError: (callback?: (error: any) => void): void => {
        nativeAd.offError?.(callback);
      },
      destroy: (): void => {
        nativeAd.destroy?.();
      },
    };

    return Promise.resolve(wrapper);
  }

  private getPlatform(): { name: PlatformName; api: MiniGamePlatform } {
    const platform = this.getPlatformOrNull();
    if (platform) {
      return platform;
    }

    throw new Error('Unsupported platform: wx or tt global API was not found');
  }

  private getPlatformOrNull(): { name: PlatformName; api: MiniGamePlatform } | null {
    const globalRef = globalThis as {
      wx?: MiniGamePlatform;
      tt?: MiniGamePlatform;
    };

    if (globalRef.wx) {
      return { name: 'wechat', api: globalRef.wx };
    }

    if (globalRef.tt) {
      return { name: 'douyin', api: globalRef.tt };
    }

    return null;
  }
}
