import {
  _decorator,
  Asset,
  Button,
  Color,
  Component,
  ImageAsset,
  Label,
  LabelOutline,
  Layers,
  Node,
  resources,
  Sprite,
  SpriteFrame,
  Texture2D,
  UITransform,
  Vec3,
  view,
} from 'cc';
import { GlobalData } from './GlobalData';
import { SceneManager, SceneName } from './SceneManager';

const { ccclass } = _decorator;

interface NavItemConfig {
  name: string;
  iconPath: string;
  label: string;
  designX: number;
  onClick: () => Promise<void>;
}

interface GameCardConfig {
  name: string;
  spritePath: string;
  title: string;
  scoreText: string;
  designX: number;
  onClick: () => Promise<void>;
}

@ccclass('Main')
export class Main extends Component {
  private readonly designWidth = 750;

  private readonly designHeight = 1334;

  private readonly defaultNickname = '\u5feb\u4e50\u5c0f\u73a9\u5bb6';

  private readonly defaultGold = 12860;

  start(): void {
    console.log('[Main] start');
    void this.buildHomeView();
  }

  private async buildHomeView(): Promise<void> {
    this.prepareRootNode();
    this.node.removeAllChildren();

    await this.createSpriteNodeByDesign('Background', 'home/background', 750, 1800, 375, this.getBackgroundCenterY());
    await this.buildHeader();
    await this.buildGameCards();
    await this.buildBottomNav();
  }

  private prepareRootNode(): void {
    this.node.layer = Layers.Enum.UI_2D;
    this.node.setPosition(Vec3.ZERO);

    const transform = this.node.getComponent(UITransform) || this.node.addComponent(UITransform);
    transform.setContentSize(this.designWidth, this.designHeight);
  }

  private async buildHeader(): Promise<void> {
    await this.createSpriteNodeByDesign('PlayerAvatar', 'home/player_avatar_frame', 132, 132, 104, 122);
    this.createLabelByDesign('NicknameLabel', this.getDisplayNickname(), 40, new Color(100, 55, 25, 255), 294, 121, 260, 62, {
      bold: true,
    });

    await this.createSpriteNodeByDesign('CoinFrame', 'home/coin_background_frame', 258, 80, 596, 122);
    await this.createSpriteNodeByDesign('CoinIcon', 'home/coin', 70, 70, 523, 122);
    this.createLabelByDesign('GoldLabel', String(this.getDisplayGold()), 44, new Color(100, 55, 25, 255), 645, 122, 150, 66, {
      bold: true,
    });
  }

  private async buildGameCards(): Promise<void> {
    const cards: GameCardConfig[] = [
      {
        name: 'GameCardStack',
        spritePath: 'home/home_card_stack_alpha',
        title: '\u53e0\u9ad8\u697c',
        scoreText: '\u4eca\u65e5\u6700\u9ad8\u5206 25',
        designX: 200,
        onClick: () => this.safeSwitchScene(SceneName.GAME1),
      },
      {
        name: 'GameCardFog',
        spritePath: 'home/home_card_fog_alpha',
        title: '\u6570\u5b57\u8ff7\u96fe',
        scoreText: '\u4eca\u65e5\u6700\u9ad8\u5206 12',
        designX: 550,
        onClick: () => this.safeSwitchScene(SceneName.GAME2),
      },
    ];

    for (const card of cards) {
      await this.createGameCard(card);
    }
  }

  private async createGameCard(config: GameCardConfig): Promise<void> {
    const cardNode = await this.createSpriteNodeByDesign(config.name, config.spritePath, 330, 710, config.designX, 665);
    const button = cardNode.addComponent(Button);
    button.transition = Button.Transition.SCALE;
    button.zoomScale = 1.025;
    cardNode.on(Button.EventType.CLICK, () => {
      void config.onClick();
    });

    this.createTitleWithShadow(cardNode, `${config.name}Title`, config.title, 0, 244);
    this.createLabel(`${config.name}Score`, config.scoreText, 34, Color.WHITE, 0, 112, 262, 54, {
      bold: true,
      outlineColor: new Color(128, 63, 19, 255),
      outlineWidth: 1.5,
    }, cardNode);
  }

  private async buildBottomNav(): Promise<void> {
    await this.createSpriteNodeByDesign('BottomNavFrame', 'home/bottom_option_background_frame', 680, 148, 375, 1208);
    await this.createSpriteNodeByDesign('BottomNavSeparators', 'home/bottom_option_separators', 363, 89, 382, 1211);

    const navItems: NavItemConfig[] = [
      {
        name: 'ShopButton',
        iconPath: 'home/shop_icon',
        label: '\u5546\u5e97',
        designX: 120,
        onClick: () => this.safeSwitchScene(SceneName.SHOP),
      },
      {
        name: 'RankButton',
        iconPath: 'home/rank_icon',
        label: '\u6392\u884c\u699c',
        designX: 290,
        onClick: () => this.safeSwitchScene(SceneName.RANK),
      },
      {
        name: 'ActivityButton',
        iconPath: 'home/gift_icon',
        label: '\u6d3b\u52a8',
        designX: 460,
        onClick: () => this.safeSwitchScene(SceneName.ACTIVITY),
      },
      {
        name: 'MoreButton',
        iconPath: 'home/more_icon',
        label: '\u66f4\u591a',
        designX: 630,
        onClick: () => this.safeSwitchScene(SceneName.MORE),
      },
    ];

    for (const item of navItems) {
      await this.createBottomNavItem(item);
    }
  }

  private async createBottomNavItem(config: NavItemConfig): Promise<void> {
    const itemNode = new Node(config.name);
    itemNode.layer = Layers.Enum.UI_2D;
    itemNode.parent = this.node;
    itemNode.setPosition(this.toCocosX(config.designX), this.toCocosY(1208), 0);

    const transform = itemNode.addComponent(UITransform);
    transform.setContentSize(150, 132);

    const button = itemNode.addComponent(Button);
    button.transition = Button.Transition.SCALE;
    button.zoomScale = 1.06;
    itemNode.on(Button.EventType.CLICK, () => {
      void config.onClick();
    });

    await this.createSpriteNode(`${config.name}Icon`, config.iconPath, 86, 86, 0, 22, itemNode);
    this.createLabel(`${config.name}Label`, config.label, 30, new Color(100, 55, 25, 255), 0, -44, 144, 44, {
      bold: true,
    }, itemNode);
  }

  private async createSpriteNodeByDesign(
    name: string,
    resourcePath: string,
    width: number,
    height: number,
    designX: number,
    designY: number,
    parent: Node = this.node,
  ): Promise<Node> {
    return this.createSpriteNode(
      name,
      resourcePath,
      width,
      height,
      this.toCocosX(designX),
      this.toCocosY(designY),
      parent,
    );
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

  private createLabelByDesign(
    name: string,
    text: string,
    fontSize: number,
    color: Color,
    designX: number,
    designY: number,
    width: number,
    height: number,
    options: {
      bold?: boolean;
      outlineColor?: Color;
      outlineWidth?: number;
    } = {},
    parent: Node = this.node,
  ): Label {
    return this.createLabel(name, text, fontSize, color, this.toCocosX(designX), this.toCocosY(designY), width, height, options, parent);
  }

  private createLabel(
    name: string,
    text: string,
    fontSize: number,
    color: Color,
    x: number,
    y: number,
    width: number,
    height: number,
    options: {
      bold?: boolean;
      outlineColor?: Color;
      outlineWidth?: number;
    } = {},
    parent: Node = this.node,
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
    label.isBold = !!options.bold;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;

    if (options.outlineColor && options.outlineWidth) {
      const outline = node.addComponent(LabelOutline);
      outline.color = options.outlineColor;
      outline.width = options.outlineWidth;
    }

    return label;
  }

  private createTitleWithShadow(parent: Node, name: string, text: string, x: number, y: number): void {
    this.createLabel(`${name}Shadow`, text, 50, new Color(100, 55, 25, 255), x + 4, y - 5, 260, 74, {
      bold: true,
    }, parent);
    this.createLabel(name, text, 50, Color.WHITE, x, y, 260, 74, {
      bold: true,
      outlineColor: new Color(100, 55, 25, 255),
      outlineWidth: 4,
    }, parent);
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
          console.error(`[Main] load sprite failed: ${resourcePath}`, finalError);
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

  private getDisplayNickname(): string {
    const userInfo = GlobalData.getInstance().userInfo || {};
    return userInfo.nickname || userInfo.nickName || userInfo.name || this.defaultNickname;
  }

  private getDisplayGold(): number {
    const gold = GlobalData.getInstance().gold;
    return gold > 0 ? gold : this.defaultGold;
  }

  private getBackgroundCenterY(): number {
    const visibleHeight = view.getVisibleSize().height;
    const extraHeight = Math.max(0, visibleHeight - this.designHeight);
    return 900 - extraHeight / 2;
  }

  private async safeSwitchScene(sceneName: string): Promise<void> {
    try {
      await SceneManager.getInstance().loadScene(sceneName);
    } catch (error) {
      console.warn(`[Main] scene not ready: ${sceneName}`, error);
    }
  }

  private toCocosX(designX: number): number {
    return designX - this.designWidth / 2;
  }

  private toCocosY(designY: number): number {
    return this.designHeight / 2 - designY;
  }
}
