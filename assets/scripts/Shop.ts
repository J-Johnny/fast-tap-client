import {
  _decorator,
  Asset,
  Button,
  Color,
  Component,
  EventMouse,
  EventTouch,
  Graphics,
  ImageAsset,
  Label,
  LabelOutline,
  Layers,
  Mask,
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
import { SceneManager } from './SceneManager';

const { ccclass } = _decorator;

interface ShopItemConfig {
  name: string;
  iconPath: string;
  title: string;
  price: string;
  oldPrice?: string;
  discount?: string;
}

@ccclass('Shop')
export class Shop extends Component {
  private readonly designWidth = 750;

  private readonly designHeight = 1334;

  private readonly defaultGold = 12860;

  private readonly productImageScale = 1.3;

  private scrollContent: Node | null = null;

  private scrollMinY = 0;

  private scrollMaxY = 0;

  private scrollThumbNode: Node | null = null;

  start(): void {
    console.log('[Shop] start');
    void this.buildShopView();
  }

  private async buildShopView(): Promise<void> {
    this.prepareRootNode();
    this.node.removeAllChildren();

    await this.createSpriteNodeByDesign('Background', 'shop/background', 750, 1800, 375, this.getBackgroundCenterY());
    await this.buildHeader();
    await this.buildTitle();
    await this.buildProductGrid();
    await this.buildScrollbar();
    await this.buildFloatingGift();
  }

  private prepareRootNode(): void {
    this.node.layer = Layers.Enum.UI_2D;
    this.node.setPosition(Vec3.ZERO);

    const transform = this.node.getComponent(UITransform) || this.node.addComponent(UITransform);
    transform.setContentSize(this.designWidth, this.designHeight);
  }

  private async buildHeader(): Promise<void> {
    await this.createSpriteNodeByDesign('CoinPlate', 'shop/coin_plate', 210, 76, 168, 76);
    await this.createSpriteNodeByDesign('MoneyBag', 'shop/money_bag', 100, 104, 76, 74);
    this.createLabelByDesign('GoldLabel', String(this.getDisplayGold()), 42, new Color(100, 55, 25, 255), 188, 76, 145, 58, {
      bold: true,
    });

    const closeNode = await this.createSpriteNodeByDesign('CloseButton', 'shop/close_button', 76, 76, 681, 76);
    const button = closeNode.addComponent(Button);
    button.transition = Button.Transition.SCALE;
    button.zoomScale = 1.08;
    closeNode.on(Button.EventType.CLICK, () => {
      void SceneManager.getInstance().switchToMain();
    });
  }

  private async buildTitle(): Promise<void> {
    await this.createSpriteNodeByDesign('TitleBanner', 'shop/title_banner', 672, 84, 375, 253);
    this.createLabelByDesign('TitleLabelShadow', '\u5546\u54c1\u5217\u8868', 54, new Color(128, 63, 19, 255), 379, 257, 300, 72, {
      bold: true,
    });
    this.createLabelByDesign('TitleLabel', '\u5546\u54c1\u5217\u8868', 54, Color.WHITE, 375, 252, 300, 72, {
      bold: true,
      outlineColor: new Color(128, 63, 19, 255),
      outlineWidth: 3,
    });
  }

  private async buildProductGrid(): Promise<void> {
    const items = this.getShopItems();
    const panelWidth = 890;
    const panelHeight = 1045;
    const panelDesignX = 375;
    const panelDesignY = 815;
    const scrollAreaWidth = 692;
    const scrollAreaHeight = 960;
    const scrollAreaDesignX = panelDesignX;
    const scrollAreaDesignY = panelDesignY;
    const rowGap = 350;
    const cardHeight = 252 * this.productImageScale;
    const rowCount = Math.ceil(items.length / 3);
    const contentHeight = cardHeight + rowGap * (rowCount - 1);
    const columnCenters = [-230, 0, 230];

    await this.createSpriteNodeByDesign('ShopListPanel', 'shop/shop_list_panel', panelWidth, panelHeight, panelDesignX, panelDesignY);

    const viewportNode = new Node('ShopScrollViewport');
    viewportNode.layer = Layers.Enum.UI_2D;
    viewportNode.parent = this.node;
    viewportNode.setPosition(this.toCocosX(scrollAreaDesignX), this.toCocosY(scrollAreaDesignY), 0);

    const viewportTransform = viewportNode.addComponent(UITransform);
    viewportTransform.setContentSize(scrollAreaWidth, scrollAreaHeight);

    const mask = viewportNode.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_RECT;

    const contentNode = new Node('ShopScrollContent');
    contentNode.layer = Layers.Enum.UI_2D;
    contentNode.parent = viewportNode;

    const contentTransform = contentNode.addComponent(UITransform);
    contentTransform.setContentSize(scrollAreaWidth, contentHeight);

    this.scrollContent = contentNode;
    this.scrollMinY = (scrollAreaHeight - contentHeight) / 2;
    this.scrollMaxY = (contentHeight - scrollAreaHeight) / 2;
    this.setScrollContentY(this.scrollMinY);
    this.bindScrollEvents(viewportNode);

    for (let index = 0; index < items.length; index += 1) {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const itemY = contentHeight / 2 - cardHeight / 2 - row * rowGap;
      await this.createProductCard(items[index], columnCenters[col], itemY, contentNode);
    }
  }

  private async createProductCard(item: ShopItemConfig, x: number, y: number, parent: Node): Promise<void> {
    const scale = this.productImageScale;
    const cardNode = await this.createSpriteNode(`${item.name}Card`, 'shop/product_card', 162 * scale, 252 * scale, x, y, parent);
    await this.createSpriteNode(`${item.name}Icon`, item.iconPath, 112 * scale, 112 * scale, 0, 42 * scale, cardNode);

    const titleWidth = item.oldPrice ? 230 : 180;
    this.createLabel(`${item.name}Title`, item.title, 28, new Color(96, 49, 24, 255), 0, -42 * scale, titleWidth, 42, {
      bold: true,
    }, cardNode);

    if (item.oldPrice && item.discount) {
      await this.createSpriteNode(`${item.name}DiscountRibbon`, 'shop/discount_ribbon', 78 * scale, 58 * scale, -42 * scale, 97 * scale, cardNode);
      this.createLabel(`${item.name}DiscountText`, item.discount, 25, Color.WHITE, -55 * scale, 95 * scale, 68, 32, {
        bold: true,
      }, cardNode);
      this.createLabel(`${item.name}OldPrice`, item.oldPrice, 26, new Color(137, 126, 105, 255), -30 * scale, -95 * scale, 70, 34, {
        bold: true,
        strikeThrough: true,
      }, cardNode);
      this.createLabel(`${item.name}Price`, item.price, 31, new Color(232, 84, 28, 255), 42 * scale, -95 * scale, 82, 40, {
        bold: true,
      }, cardNode);
      return;
    }

    this.createLabel(`${item.name}Price`, item.price, 32, new Color(232, 84, 28, 255), 0, -95 * scale, 130, 42, {
      bold: true,
    }, cardNode);
  }

  private async buildScrollbar(): Promise<void> {
    await this.createSpriteNodeByDesign('ScrollbarTrack', 'shop/scrollbar_track', 16, 684, 727, 812);
    this.scrollThumbNode = await this.createSpriteNodeByDesign('ScrollbarThumb', 'shop/scrollbar_thumb', 14, 214, 727, 666);
    this.updateScrollThumb();
  }

  private bindScrollEvents(viewportNode: Node): void {
    viewportNode.on(Node.EventType.TOUCH_MOVE, this.onScrollTouchMove, this);
    viewportNode.on(Node.EventType.MOUSE_WHEEL, this.onScrollMouseWheel, this);
  }

  private onScrollTouchMove(event: EventTouch): void {
    const delta = event.getUIDelta();
    this.setScrollContentY(this.getScrollContentY() + delta.y);
  }

  private onScrollMouseWheel(event: EventMouse): void {
    this.setScrollContentY(this.getScrollContentY() + event.getScrollY() * 0.45);
  }

  private setScrollContentY(y: number): void {
    if (!this.scrollContent) {
      return;
    }

    const clampedY = Math.min(this.scrollMaxY, Math.max(this.scrollMinY, y));
    this.scrollContent.setPosition(0, clampedY, 0);
    this.updateScrollThumb();
  }

  private getScrollContentY(): number {
    return this.scrollContent ? this.scrollContent.position.y : 0;
  }

  private updateScrollThumb(): void {
    if (!this.scrollThumbNode || !this.scrollContent) {
      return;
    }

    const scrollRange = this.scrollMaxY - this.scrollMinY;
    const progress = scrollRange > 0 ? (this.getScrollContentY() - this.scrollMinY) / scrollRange : 0;
    const thumbDesignY = 683 + progress * 259;
    this.scrollThumbNode.setPosition(this.toCocosX(727), this.toCocosY(thumbDesignY), 0);
  }

  private async buildFloatingGift(): Promise<void> {
    const giftNode = await this.createSpriteNodeByDesign('FloatingGift', 'shop/floating_gift', 128, 128, 657, 1184);
    const button = giftNode.addComponent(Button);
    button.transition = Button.Transition.SCALE;
    button.zoomScale = 1.08;
    giftNode.on(Button.EventType.CLICK, () => {
      console.log('[Shop] floating gift clicked');
    });

    this.createCircleBadge(giftNode, 'GiftRedDot', 34, 44);
  }

  private createCircleBadge(parent: Node, name: string, x: number, y: number): void {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.parent = parent;
    node.setPosition(x, y, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(30, 30);

    const graphics = node.addComponent(Graphics);
    graphics.fillColor = Color.WHITE;
    graphics.circle(0, 0, 15);
    graphics.fill();

    graphics.fillColor = new Color(255, 30, 30, 255);
    graphics.circle(0, 0, 12);
    graphics.fill();
  }

  private getShopItems(): ShopItemConfig[] {
    return [
      {
        name: 'LifeCard',
        iconPath: 'shop/life_card_icon',
        title: '\u7eed\u547d\u5361',
        price: '100\u91d1\u5e01',
      },
      {
        name: 'HintCard',
        iconPath: 'shop/hint_card_icon',
        title: '\u63d0\u793a\u5361',
        price: '50\u91d1\u5e01',
      },
      {
        name: 'DoubleCoupon',
        iconPath: 'shop/double_coupon_icon',
        title: '\u53cc\u500d\u5238',
        price: '200\u91d1\u5e01',
      },
      {
        name: 'NoAdsCard',
        iconPath: 'shop/no_ads_card_icon',
        title: '\u514d\u5e7f\u544a\u5361',
        price: '120\u91d1\u5e01',
      },
      {
        name: 'SmallGift',
        iconPath: 'shop/small_gift_icon',
        title: '\u5c0f\u793c\u5305',
        oldPrice: '300',
        price: '270',
        discount: '-10%',
      },
      {
        name: 'LavaEye',
        iconPath: 'shop/lava_eye_skin_icon',
        title: '\u7194\u5ca9\u4e4b\u773c\u76ae\u80a4',
        oldPrice: '800',
        price: '560',
        discount: '-30%',
      },
      {
        name: 'IceHand',
        iconPath: 'shop/ice_hand_skin_icon',
        title: '\u5bd2\u51b0\u4e4b\u624b\u76ae\u80a4',
        oldPrice: '800',
        price: '560',
        discount: '-30%',
      },
      {
        name: 'LightningMark',
        iconPath: 'shop/lightning_mark_skin_icon',
        title: '\u96f7\u7535\u5370\u8bb0\u76ae\u80a4',
        oldPrice: '800',
        price: '560',
        discount: '-30%',
      },
      {
        name: 'ForestBreath',
        iconPath: 'shop/forest_breath_skin_icon',
        title: '\u68ee\u6797\u4e4b\u606f\u76ae\u80a4',
        oldPrice: '800',
        price: '560',
        discount: '-30%',
      },
      {
        name: 'StarPhantom',
        iconPath: 'shop/star_phantom_skin_icon',
        title: '\u661f\u7a7a\u5e7b\u5f71\u76ae\u80a4',
        oldPrice: '1200',
        price: '960',
        discount: '-20%',
      },
      {
        name: 'GoldenAge',
        iconPath: 'shop/golden_age_skin_icon',
        title: '\u9ec4\u91d1\u65f6\u4ee3\u76ae\u80a4',
        oldPrice: '1200',
        price: '960',
        discount: '-20%',
      },
      {
        name: 'NextGem',
        iconPath: 'shop/next_gem_icon',
        title: '\u6df1\u6d77\u5b9d\u77f3\u76ae\u80a4',
        oldPrice: '1200',
        price: '960',
        discount: '-20%',
      },
    ];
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
      strikeThrough?: boolean;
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
      strikeThrough?: boolean;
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

    if (options.strikeThrough) {
      this.createStrikeLine(node, width);
    }

    return label;
  }

  private createStrikeLine(parent: Node, width: number): void {
    const node = new Node('StrikeLine');
    node.layer = Layers.Enum.UI_2D;
    node.parent = parent;
    node.setPosition(0, 0, 0);

    const transform = node.addComponent(UITransform);
    transform.setContentSize(width * 0.72, 4);

    const graphics = node.addComponent(Graphics);
    graphics.fillColor = new Color(137, 126, 105, 255);
    graphics.rect(-width * 0.36, -2, width * 0.72, 4);
    graphics.fill();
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
          console.error(`[Shop] load sprite failed: ${resourcePath}`, finalError);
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

  private getDisplayGold(): number {
    const gold = GlobalData.getInstance().gold;
    return gold > 0 ? gold : this.defaultGold;
  }

  private getBackgroundCenterY(): number {
    const visibleHeight = view.getVisibleSize().height;
    const extraHeight = Math.max(0, visibleHeight - this.designHeight);
    return 900 - extraHeight / 2;
  }

  private toCocosX(designX: number): number {
    return designX - this.designWidth / 2;
  }

  private toCocosY(designY: number): number {
    return this.designHeight / 2 - designY;
  }
}
