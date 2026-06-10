import {
  _decorator,
  Asset,
  Button,
  Color,
  Component,
  EditBox,
  Graphics,
  ImageAsset,
  Label,
  Layers,
  Node,
  resources,
  Sprite,
  SpriteFrame,
  Texture2D,
  UITransform,
  Vec3,
} from 'cc';
import { GlobalData } from '../GlobalData';
import { API_BASE_URL } from '../GameConst';
import { Network } from '../Network';
import { PlatformAdapter } from '../PlatformAdapter';
import { PlayerDataBackup } from '../PlayerDataBackup';
import { PlayerDataStore } from '../PlayerDataStore';
import { SceneManager, SceneName as SceneNames } from '../SceneManager';

const { ccclass } = _decorator;

type MiniGamePlatformName = 'wx' | 'tt';

interface LoginResponse {
  token?: string;
  open_id?: string;
  userInfo?: any;
}

interface ToastPlatform {
  showToast?: (options: { title: string; icon?: string; duration?: number }) => void;
  showModal?: (options: { title: string; content: string; showCancel?: boolean }) => void;
}

@ccclass('LoadingCtrl')
export class LoadingCtrl extends Component {
  private readonly designWidth = 750;

  private readonly designHeight = 1334;

  private readonly maxRetryCount = 3;

  private readonly minVisibleDurationMs = 1000;

  private readonly progressTrackWidth = 430;

  private readonly progressTrackHeight = 34;

  private percentLabel: Label | null = null;

  private statusLabel: Label | null = null;

  private progressFillTransform: UITransform | null = null;

  private loginPanel: Node | null = null;

  private usernameEditBox: EditBox | null = null;

  private passwordEditBox: EditBox | null = null;

  private loginButton: Button | null = null;

  private loginButtonLabel: Label | null = null;

  private loginMessageLabel: Label | null = null;

  private browserLoginStartedAt = 0;

  start(): void {
    console.log('[LoadingCtrl] start');
    void this.startLoadingFlow();
  }

  private async startLoadingFlow(): Promise<void> {
    const startedAt = Date.now();
    await this.buildLoadingView();

    if (this.isBrowserLogin()) {
      this.browserLoginStartedAt = startedAt;
      this.showBrowserLoginPanel();
      return;
    }

    await this.loginAndEnterMain(startedAt);
  }

  private async buildLoadingView(): Promise<void> {
    this.prepareRootNode();
    this.createWhiteBackground();

    await Promise.allSettled([
      this.createSpriteNode('DecorDots', 'loading/decor_dots', 560, 330, 0, 350),
      this.createSpriteNode('Logo', 'loading/loading_logo', 250, 250, 0, 365),
      this.createProgressBar(),
    ]);

    this.createLabel('TitleCn', '\u5feb\u70b9\uff0c\u70b9', 58, new Color(111, 63, 31, 255), 0, 150);
    this.createLabel('TitleEn', 'Fast Tap', 38, new Color(242, 89, 30, 255), 0, 92);
    this.percentLabel = this.createLabel('PercentLabel', '0%', 38, new Color(111, 63, 31, 255), 0, -17);
    this.statusLabel = this.createLabel(
      'StatusLabel',
      '\u6b63\u5728\u52a0\u8f7d\u8d44\u6e90...',
      30,
      new Color(111, 63, 31, 255),
      0,
      -142,
    );
    this.createLabel('TipsLabel', '\u8bf7\u7a0d\u5019', 26, new Color(130, 92, 63, 255), 0, -188);
    this.setProgress(0);
  }

  private async loginAndEnterMain(startedAt: number): Promise<void> {
    try {
      await this.runWithRetry(async () => {
        this.setStatus('\u6b63\u5728\u767b\u5f55...');
        this.setProgress(0.15);

        const platform = this.getPlatformName();
        const code = await PlatformAdapter.getInstance().login();
        this.setProgress(0.35);

        this.setStatus('\u6b63\u5728\u540c\u6b65\u8d26\u53f7...');
        const loginData = await Network.getInstance().post(`${API_BASE_URL}/api/auth/login`, {
          code,
          platform,
        });
        this.setProgress(0.66);

        await this.saveLoginData(loginData);
        this.setProgress(0.8);
      });

      await this.enterMainScene(startedAt);
    } catch (error) {
      console.error('[LoadingCtrl] login failed:', error);
      this.setStatus('\u52a0\u8f7d\u5931\u8d25');
      this.showError('Network error. Please try again.');
    }
  }

  private async loginWithAccount(): Promise<void> {
    if (!this.usernameEditBox || !this.passwordEditBox || !this.loginButton) {
      return;
    }

    const username = this.usernameEditBox.string.trim();
    const password = this.passwordEditBox.string.trim();

    if (!username || !password) {
      this.setLoginMessage('\u8bf7\u8f93\u5165\u8d26\u53f7\u548c\u5bc6\u7801', true);
      return;
    }

    try {
      this.setAccountLoginBusy(true);
      this.setLoginMessage('\u6b63\u5728\u767b\u5f55...', false);
      this.setStatus('\u6b63\u5728\u540c\u6b65\u8d26\u53f7...');
      this.setProgress(0.35);

      const loginData = await Network.getInstance().post(`${API_BASE_URL}/api/auth/login`, {
        username,
        password,
        nickname: username,
      });

      await this.saveLoginData(loginData);
      this.setProgress(0.8);
      this.loginPanel?.destroy();
      this.loginPanel = null;

      await this.enterMainScene(this.browserLoginStartedAt || Date.now());
    } catch (error) {
      console.error('[LoadingCtrl] account login failed:', error);
      this.setProgress(0.35);
      this.setStatus('\u8d26\u53f7\u767b\u5f55\u5931\u8d25');
      this.setLoginMessage(
        '\u767b\u5f55\u5931\u8d25\uff0c\u8bf7\u68c0\u67e5\u8d26\u53f7\u5bc6\u7801\u6216\u540e\u7aef\u670d\u52a1',
        true,
      );
      this.setAccountLoginBusy(false);
    }
  }

  private async enterMainScene(startedAt: number): Promise<void> {
    this.setStatus('\u6b63\u5728\u8fdb\u5165\u6e38\u620f...');
    await this.waitForMinimumVisibleTime(startedAt);
    await SceneManager.getInstance().loadScene(SceneNames.MAIN, (finished, total) => {
      const sceneProgress = total > 0 ? finished / total : 1;
      this.setProgress(0.8 + sceneProgress * 0.2);
    });
  }

  private prepareRootNode(): void {
    this.node.layer = Layers.Enum.UI_2D;
    this.node.setPosition(Vec3.ZERO);

    const transform = this.node.getComponent(UITransform) || this.node.addComponent(UITransform);
    transform.setContentSize(this.designWidth, this.designHeight);
  }

  private createWhiteBackground(): void {
    const node = new Node('WhiteBackground');
    node.layer = Layers.Enum.UI_2D;
    node.parent = this.node;
    node.setPosition(Vec3.ZERO);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(this.designWidth, this.designHeight);

    const graphics = node.addComponent(Graphics);
    graphics.fillColor = Color.WHITE;
    graphics.rect(-this.designWidth / 2, -this.designHeight / 2, this.designWidth, this.designHeight);
    graphics.fill();
  }

  private async createProgressBar(): Promise<void> {
    const barNode = new Node('ProgressBar');
    barNode.layer = Layers.Enum.UI_2D;
    barNode.parent = this.node;
    barNode.setPosition(0, -72, 0);

    const barTransform = barNode.addComponent(UITransform);
    barTransform.setContentSize(this.progressTrackWidth, this.progressTrackHeight);

    await this.createSpriteNode(
      'ProgressTrack',
      'loading/progress_track',
      this.progressTrackWidth,
      this.progressTrackHeight,
      0,
      0,
      barNode,
    );

    const fillNode = await this.createSpriteNode(
      'ProgressFill',
      'loading/progress_fill_66',
      0,
      this.progressTrackHeight,
      -this.progressTrackWidth / 2,
      0,
      barNode,
    );

    this.progressFillTransform = fillNode.getComponent(UITransform);
    this.progressFillTransform?.setAnchorPoint(0, 0.5);
  }

  private async createSpriteNode(
    name: string,
    resourcePath: string,
    width: number,
    height: number,
    x: number,
    y: number,
    parent: Node = this.node,
  ): Promise<Node> {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.parent = parent;
    node.setPosition(x, y, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(width, height);

    const sprite = node.addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.spriteFrame = await this.loadSpriteFrame(resourcePath);

    return node;
  }

  private createLabel(name: string, text: string, fontSize: number, color: Color, x: number, y: number): Label {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.parent = this.node;
    node.setPosition(x, y, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(this.designWidth, fontSize + 16);

    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 8;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;

    return label;
  }

  private showBrowserLoginPanel(): void {
    this.setStatus('\u8bf7\u8f93\u5165\u8d26\u53f7\u5bc6\u7801\u767b\u5f55');
    this.setProgress(0.1);

    const panel = new Node('AccountLoginPanel');
    panel.layer = Layers.Enum.UI_2D;
    panel.parent = this.node;
    panel.setPosition(0, -365, 0);
    this.loginPanel = panel;

    const panelTransform = panel.addComponent(UITransform);
    panelTransform.setContentSize(560, 360);

    const panelGraphics = panel.addComponent(Graphics);
    panelGraphics.fillColor = new Color(255, 248, 235, 245);
    panelGraphics.roundRect(-280, -180, 560, 360, 24);
    panelGraphics.fill();
    panelGraphics.lineWidth = 3;
    panelGraphics.strokeColor = new Color(226, 199, 162, 255);
    panelGraphics.roundRect(-280, -180, 560, 360, 24);
    panelGraphics.stroke();

    this.createLabelInParent(
      panel,
      'LoginTitle',
      '\u8d26\u53f7\u767b\u5f55',
      34,
      new Color(111, 63, 31, 255),
      0,
      126,
      500,
      52,
    );
    this.usernameEditBox = this.createEditBox(
      panel,
      'UsernameInput',
      '\u8bf7\u8f93\u5165\u8d26\u53f7',
      false,
      0,
      52,
    );
    this.passwordEditBox = this.createEditBox(
      panel,
      'PasswordInput',
      '\u8bf7\u8f93\u5165\u5bc6\u7801',
      true,
      0,
      -28,
    );
    this.loginMessageLabel = this.createLabelInParent(
      panel,
      'LoginMessage',
      '\u9996\u6b21\u767b\u5f55\u4f1a\u81ea\u52a8\u521b\u5efa\u8d26\u53f7',
      22,
      new Color(130, 92, 63, 255),
      0,
      -84,
      500,
      40,
    );
    this.loginButton = this.createLoginButton(panel, 0, -132);

    this.setLoginMessage('\u9996\u6b21\u767b\u5f55\u4f1a\u81ea\u52a8\u521b\u5efa\u8d26\u53f7', false);
  }

  private createEditBox(parent: Node, name: string, placeholder: string, password: boolean, x: number, y: number): EditBox {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.parent = parent;
    node.setPosition(x, y, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(440, 58);

    const background = new Node(`${name}Background`);
    background.layer = Layers.Enum.UI_2D;
    background.parent = node;
    background.setPosition(Vec3.ZERO);

    const backgroundTransform = background.addComponent(UITransform);
    backgroundTransform.setContentSize(440, 58);

    const graphics = background.addComponent(Graphics);
    graphics.fillColor = Color.WHITE;
    graphics.roundRect(-220, -29, 440, 58, 14);
    graphics.fill();
    graphics.lineWidth = 2;
    graphics.strokeColor = new Color(226, 199, 162, 255);
    graphics.roundRect(-220, -29, 440, 58, 14);
    graphics.stroke();

    const editBox = node.addComponent(EditBox);
    editBox.inputMode = EditBox.InputMode.ANY;
    editBox.inputFlag = password ? EditBox.InputFlag.PASSWORD : EditBox.InputFlag.DEFAULT;
    editBox.maxLength = 32;

    const textLabel = this.createEditBoxLabel(node, 'TEXT_LABEL', '', new Color(80, 56, 40, 255));
    const placeholderLabel = this.createEditBoxLabel(node, 'PLACEHOLDER_LABEL', placeholder, new Color(166, 132, 100, 255));
    editBox.textLabel = textLabel;
    editBox.placeholderLabel = placeholderLabel;
    editBox.placeholder = placeholder;

    return editBox;
  }

  private createEditBoxLabel(parent: Node, name: string, text: string, color: Color): Label {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.parent = parent;
    node.setPosition(0, 0, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(400, 58);

    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = 24;
    label.lineHeight = 32;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.LEFT;
    label.verticalAlign = Label.VerticalAlign.CENTER;

    return label;
  }

  private createLoginButton(parent: Node, x: number, y: number): Button {
    const node = new Node('LoginButton');
    node.layer = Layers.Enum.UI_2D;
    node.parent = parent;
    node.setPosition(x, y, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(260, 64);

    const graphics = node.addComponent(Graphics);
    graphics.fillColor = new Color(242, 89, 30, 255);
    graphics.roundRect(-130, -32, 260, 64, 18);
    graphics.fill();

    const button = node.addComponent(Button);
    button.transition = Button.Transition.SCALE;
    button.zoomScale = 1.03;
    node.on(Button.EventType.CLICK, () => {
      void this.loginWithAccount();
    });

    this.loginButtonLabel = this.createLabelInParent(
      node,
      'LoginButtonLabel',
      '\u767b\u5f55',
      28,
      Color.WHITE,
      0,
      0,
      240,
      54,
    );

    return button;
  }

  private createLabelInParent(
    parent: Node,
    name: string,
    text: string,
    fontSize: number,
    color: Color,
    x: number,
    y: number,
    width: number,
    height: number,
  ): Label {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.parent = parent;
    node.setPosition(x, y, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(width, height);

    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 8;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;

    return label;
  }

  private setAccountLoginBusy(isBusy: boolean): void {
    if (this.loginButton) {
      this.loginButton.interactable = !isBusy;
    }

    if (this.loginButtonLabel) {
      this.loginButtonLabel.string = isBusy ? '\u767b\u5f55\u4e2d...' : '\u767b\u5f55';
    }
  }

  private setLoginMessage(message: string, isError: boolean): void {
    if (!this.loginMessageLabel) {
      return;
    }

    this.loginMessageLabel.string = message;
    this.loginMessageLabel.color = isError ? new Color(210, 64, 45, 255) : new Color(130, 92, 63, 255);
  }

  private async loadSpriteFrame(resourcePath: string): Promise<SpriteFrame> {
    try {
      return await this.loadResourceAsset(resourcePath, SpriteFrame);
    } catch (spriteFrameError) {
      try {
        const texture = await this.loadResourceAsset(`${resourcePath}/texture`, Texture2D);
        return this.createSpriteFrameFromTexture(texture);
      } catch (textureError) {
        try {
          const imageAsset = await this.loadResourceAsset(resourcePath, ImageAsset);
          return SpriteFrame.createWithImage(imageAsset);
        } catch (imageAssetError) {
          const finalError = imageAssetError || textureError || spriteFrameError;
          console.error(`[LoadingCtrl] load sprite failed: ${resourcePath}`, finalError);
          throw finalError;
        }
      }
    }
  }

  private loadResourceAsset<T extends Asset>(resourcePath: string, assetType: new (...args: any[]) => T): Promise<T> {
    return new Promise((resolve, reject) => {
      resources.load(resourcePath, assetType, (error: Error | null, asset: T | null) => {
        if (error || !asset) {
          reject(error || new Error(`Resource asset not found: ${resourcePath}`));
          return;
        }

        resolve(asset);
      });
    });
  }

  private createSpriteFrameFromTexture(texture: Texture2D): SpriteFrame {
    const runtimeSpriteFrame = new SpriteFrame();
    runtimeSpriteFrame.reset({ texture }, true);
    return runtimeSpriteFrame;
  }

  private setProgress(progress: number): void {
    const normalizedProgress = Math.max(0, Math.min(progress, 1));
    const percent = Math.round(normalizedProgress * 100);

    if (this.percentLabel) {
      this.percentLabel.string = `${percent}%`;
    }

    if (this.progressFillTransform) {
      this.progressFillTransform.setContentSize(this.progressTrackWidth * normalizedProgress, this.progressTrackHeight);
    }
  }

  private setStatus(status: string): void {
    if (this.statusLabel) {
      this.statusLabel.string = status;
    }
  }

  private waitForMinimumVisibleTime(startedAt: number): Promise<void> {
    const elapsed = Date.now() - startedAt;
    const remaining = this.minVisibleDurationMs - elapsed;

    if (remaining <= 0) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      setTimeout(resolve, remaining);
    });
  }

  private async saveLoginData(loginData: LoginResponse): Promise<void> {
    const globalData = GlobalData.getInstance();

    globalData.token = loginData.token || '';
    globalData.userInfo = loginData.userInfo || { openId: loginData.open_id || '' };

    await this.restoreLocalFirstPlayerData();

    console.log('[LoadingCtrl] login data saved');
  }

  private async restoreLocalFirstPlayerData(): Promise<void> {
    const globalData = GlobalData.getInstance();
    const localSnapshot = PlayerDataStore.getInstance().load();

    if (localSnapshot) {
      globalData.applyPlayerData(localSnapshot.data);
      void PlayerDataBackup.getInstance().sync(localSnapshot);
      return;
    }

    try {
      const backupSnapshot = await PlayerDataBackup.getInstance().fetch();
      if (backupSnapshot) {
        globalData.applyPlayerData(backupSnapshot.data);
      }
    } catch (error) {
      console.warn('[LoadingCtrl] player backup restore failed, use default local data', error);
    }

    globalData.persistPlayerData();
  }

  private async runWithRetry(task: () => Promise<void>): Promise<void> {
    let lastError: unknown = null;

    for (let retryIndex = 0; retryIndex < this.maxRetryCount; retryIndex += 1) {
      try {
        await task();
        return;
      } catch (error) {
        lastError = error;
        console.warn(`[LoadingCtrl] login retry ${retryIndex + 1}/${this.maxRetryCount}`, error);
      }
    }

    throw lastError;
  }

  private isBrowserLogin(): boolean {
    const globalRef = globalThis as {
      wx?: unknown;
      tt?: unknown;
      window?: unknown;
      document?: unknown;
    };

    return !globalRef.wx && !globalRef.tt && !!globalRef.window && !!globalRef.document;
  }

  private getPlatformName(): MiniGamePlatformName {
    const globalRef = globalThis as {
      wx?: unknown;
      tt?: unknown;
    };

    if (globalRef.wx) {
      return 'wx';
    }

    if (globalRef.tt) {
      return 'tt';
    }

    console.warn('[LoadingCtrl] wx/tt API not found, use wx as preview platform');
    return 'wx';
  }

  private showError(message: string): void {
    const globalRef = globalThis as {
      wx?: ToastPlatform;
      tt?: ToastPlatform;
      alert?: (message: string) => void;
    };
    const platform = globalRef.wx || globalRef.tt;

    if (platform?.showToast) {
      platform.showToast({ title: message, icon: 'none', duration: 2000 });
      return;
    }

    if (platform?.showModal) {
      platform.showModal({ title: 'Notice', content: message, showCancel: false });
      return;
    }

    if (typeof globalRef.alert === 'function') {
      globalRef.alert(message);
      return;
    }

    console.warn(`[LoadingCtrl] ${message}`);
  }
}
