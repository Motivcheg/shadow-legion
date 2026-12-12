import { mountStick } from './joystick';
// Phaser-сцена мира. Здесь только рендер и ввод: правила карты живут в data,
// а DOM-панели (подсказка, диалог) подключаются через колбэки из ui.

import Phaser from 'phaser';
import { MAP_H, MAP_W, TILE, tileAt, NPCS, START, type NpcDef } from '../data/world';

export interface WorldConfig {
  heroColor: string;
  heroName: string;
  start?: { x: number; y: number };
  onLeave: () => void;
  onPrompt: (text: string | null) => void;
  onTalk: (npc: NpcDef) => void;
}

let game: Phaser.Game | null = null;
let scene: WorldScene | null = null;

export function launchWorld(parent: HTMLElement, cfg: WorldConfig): void {
  if (game) return;
  scene = new WorldScene(cfg);
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    backgroundColor: '#0a0812',
    scale: { mode: Phaser.Scale.RESIZE },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [scene],
  });
}

/** Позиция героя в пикселях карты: мир пересоздаётся при каждом возврате на карту,
 *  и без сохранения позиции герой начинал бы заново с точки спавна. */
export function getHeroPos(): { x: number; y: number } | null {
  return scene ? scene.getHeroPos() : null;
}

export function destroyWorld(): void {
  if (!game) return;
  scene?.releaseStick();
  game.destroy(true);
  game = null;
  scene = null;
}

export function setDialogOpen(open: boolean): void {
  scene?.setDialog(open);
}

function canvasTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  draw(ctx);
  tex.refresh();
}

function noiseDots(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[], n: number, seed: number): void {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    ctx.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 2);
  }
}

class WorldScene extends Phaser.Scene {
  private cfg: WorldConfig;
  private hero!: Phaser.Physics.Arcade.Sprite;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private npcObjs: { npc: NpcDef; spr: Phaser.Physics.Arcade.Sprite }[] = [];
  private dialog = false;
  private stick?: ReturnType<typeof mountStick>;
  releaseStick() { this.stick?.destroy(); this.stick = undefined; }

  constructor(cfg: WorldConfig) {
    super('world');
    this.cfg = cfg;
  }

  create(): void {
    this.buildTextures();

    // Continue the forest outside the collision wall so edge positions stay clear of controls.
    this.add.tileSprite(-192, -192, MAP_W*TILE+384, MAP_H*TILE+384, 'tl_grass')
      .setOrigin(0).setTint(0x88998c);
    for (let y = -5; y < MAP_H+5; y++) for (let x = -5; x < MAP_W+5; x++) {
      if (x >= 0 && x < MAP_W && y >= 0 && y < MAP_H) continue;
      const n = Math.abs(x * 3571 + y * 373 + x * y * 59);
      if (n % 5) this.add.image(x*TILE + 9 + n%15, y*TILE + 12 + n%11, n%9 ? 'tl_tree' : 'tl_rock')
        .setTint(0x778979);
    }
    const walls = this.physics.add.staticGroup();
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const t = tileAt(x, y);
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        if (t === '#') {
          this.add.image(px, py, 'tl_wall');
          walls.create(px, py, 'tl_wall');
        } else {
          this.add.image(px, py, 'tl_grass');
          if (t === 'T') {
            this.add.image(px, py, 'tl_tree').setDepth(8);
            walls.create(px, py, 'tl_tree');
          } else if (t === 'R') {
            this.add.image(px, py, 'tl_rock').setDepth(8);
            walls.create(px, py, 'tl_rock');
          }
        }
      }
    }

    const sx = this.cfg.start ? this.cfg.start.x : START.x * TILE + TILE / 2;
    const sy = this.cfg.start ? this.cfg.start.y : START.y * TILE + TILE / 2;
    this.hero = this.physics.add.sprite(sx, sy, 'spr_hero');
    this.hero.setDepth(10);
    this.hero.body?.setSize(18, 20);
    this.physics.add.collider(this.hero, walls);

    const cam = this.cameras.main;
    const fit = () => {
      const { width, height } = this.scale;
      if (!width || !height) return;
      const zoom = Math.max(1.45, width / (MAP_W*TILE), height / (MAP_H*TILE));
      cam.setZoom(zoom);
      const top = Math.min(116 / zoom, 120), bottom = Math.min(height * 0.19 / zoom, 140);
      const side = Math.min(width * 0.19 / zoom, 120);
      cam.setBounds(-side, -top, MAP_W*TILE + 2*side, MAP_H*TILE + top + bottom);
      cam.centerOn(this.hero.x, this.hero.y);
    };
    fit();
    this.scale.on('resize', fit);
    cam.startFollow(this.hero, true, 0.16, 0.16);

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E') as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.on('keydown-E', () => this.tryTalk());

    for (const n of NPCS) {
      const tx = this.findNpcTile();
      const spr = this.physics.add.sprite(tx.x * TILE + TILE / 2, tx.y * TILE + TILE / 2, 'spr_npc');
      spr.setDepth(9);
      spr.setInteractive({ useHandCursor: true });
      spr.on('pointerdown', () => {
        if (!this.dialog && this.near(spr)) this.cfg.onTalk(n);
      });
      const mark = this.add.text(spr.x, spr.y - 24, '!', {
        fontFamily: 'Georgia, serif', fontSize: '20px', color: '#e8b64a', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(11);
      this.tweens.add({ targets: mark, y: mark.y - 5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.npcObjs.push({ npc: n, spr });
    }

    this.stick = mountStick(this.game.canvas, document.getElementById('world-stick')!,
      () => !this.dialog && !!document.getElementById('screen-world')?.classList.contains('active'));
    this.events.once('shutdown', () => {
      this.scale.off('resize', fit);
      this.releaseStick();
    });

    const name = this.add.text(0, 0, '', { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#9a8fb0' });
    name.setText(this.cfg.heroName);
    name.setOrigin(0.5);
    name.setDepth(12);
    this.events.on('update', () => name.setPosition(this.hero.x, this.hero.y - 26));
  }

  private findNpcTile(): { x: number; y: number } {
    for (let y = 0; y < MAP_H; y++)
      for (let x = 0; x < MAP_W; x++)
        if (tileAt(x, y) === 'N') return { x, y };
    return { x: MAP_W >> 1, y: MAP_H >> 1 };
  }

  private near(spr: Phaser.Physics.Arcade.Sprite): boolean {
    return Phaser.Math.Distance.Between(this.hero.x, this.hero.y, spr.x, spr.y) < 56;
  }

  tryTalk(): void {
    if (this.dialog || !document.getElementById('screen-world')?.classList.contains('active')) return;
    for (const { npc, spr } of this.npcObjs)
      if (this.near(spr)) { this.cfg.onTalk(npc); return; }
  }

  setDialog(open: boolean): void {
    this.dialog = open;
    if (open) { this.stick?.reset(); this.hero.setVelocity(0, 0); }
  }

  getHeroPos(): { x: number; y: number } {
    return { x: this.hero.x, y: this.hero.y };
  }

  update(): void {
    if (this.dialog) return;
    if (document.hidden || !document.getElementById('screen-world')?.classList.contains('active')) {
      this.hero.setVelocity(0, 0);
      this.stick?.reset();
      return;
    }
    const k = this.keys;
    let vx = 0, vy = 0;
    if (k.A?.isDown || k.LEFT?.isDown) vx -= 1;
    if (k.D?.isDown || k.RIGHT?.isDown) vx += 1;
    if (k.W?.isDown || k.UP?.isDown) vy -= 1;
    if (k.S?.isDown || k.DOWN?.isDown) vy += 1;
    if (!vx && !vy && this.stick) ({ vx, vy } = this.stick.motion);
    const len = Math.max(1, Math.hypot(vx, vy));
    this.hero.setVelocity((vx / len) * 150, (vy / len) * 150);
    if (vx !== 0) this.hero.setFlipX(vx < 0);

    let prompt: string | null = null;
    for (const { npc, spr } of this.npcObjs)
      if (this.near(spr)) prompt = 'Поговорить · ' + npc.name;
    this.cfg.onPrompt(prompt);
  }

  private buildTextures(): void {
    canvasTexture(this, 'tl_grass', TILE, TILE, (ctx) => {
      ctx.fillStyle = '#1b2a20';
      ctx.fillRect(0, 0, TILE, TILE);
      noiseDots(ctx, TILE, TILE, ['#213426', '#172318', '#243a2a'], 26, 7);
    });
    canvasTexture(this, 'tl_wall', TILE, TILE, (ctx) => {
      ctx.fillStyle = '#332a4a';
      ctx.fillRect(0, 0, TILE, TILE);
      ctx.fillStyle = '#3d3358';
      ctx.fillRect(2, 2, TILE - 4, 12);
      ctx.fillStyle = '#2b2340';
      ctx.fillRect(0, TILE - 6, TILE, 6);
      noiseDots(ctx, TILE, TILE, ['#2f2645', '#443860'], 14, 11);
    });
    canvasTexture(this, 'tl_tree', TILE, TILE, (ctx) => {
      ctx.fillStyle = '#00000000';
      ctx.clearRect(0, 0, TILE, TILE);
      ctx.fillStyle = '#3a2a1c';
      ctx.fillRect(13, 20, 6, 10);
      ctx.fillStyle = '#1f3d26';
      ctx.beginPath();
      ctx.arc(16, 15, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b5233';
      ctx.beginPath();
      ctx.arc(13, 12, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    canvasTexture(this, 'tl_rock', TILE, TILE, (ctx) => {
      ctx.fillStyle = '#00000000';
      ctx.clearRect(0, 0, TILE, TILE);
      ctx.fillStyle = '#4a4258';
      ctx.beginPath();
      ctx.ellipse(16, 18, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c5270';
      ctx.beginPath();
      ctx.ellipse(13, 15, 6, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
    canvasTexture(this, 'spr_hero', 24, 30, (ctx) => {
      const c = this.cfg.heroColor || '#7c5cff';
      ctx.fillStyle = c;
      ctx.fillRect(6, 8, 12, 16);
      ctx.fillStyle = '#16121f';
      ctx.beginPath();
      ctx.arc(12, 7, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d0b14';
      ctx.fillRect(6, 24, 12, 4);
    });
    canvasTexture(this, 'spr_npc', 24, 30, (ctx) => {
      ctx.fillStyle = '#b98ff0';
      ctx.fillRect(6, 8, 12, 16);
      ctx.fillStyle = '#2a1f3d';
      ctx.beginPath();
      ctx.arc(12, 7, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b98ff0';
      ctx.fillRect(6, 2, 12, 2);
    });
  }
}

export function talkNearby() { scene?.tryTalk(); }
