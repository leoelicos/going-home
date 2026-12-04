import {
  BALL_MIN_R,
  BALL_R,
  BALL_TAPS,
  FEET_Y,
  FIT_BOTTOM,
  FIT_TOP,
  HORIZON_Y,
  HOUSE_X,
  ITEM_ORDER,
  MAN_END_X,
  MAN_START_X,
  MIN_VIEW_W,
  ROLL_X,
  SANTA_X,
  SNOW_X,
  type GameState,
  type ItemKind,
  type Phase,
} from "./constants";
import {
  STACK_Y,
  TAU,
  clamp,
  drawBubble,
  drawChevrons,
  drawCloud,
  drawCottage,
  drawGift,
  drawHand,
  drawHouse,
  drawMan,
  drawPine,
  drawRainbow,
  drawRidge,
  drawSanta,
  drawSleigh,
  drawSnowball,
  drawSnowman,
  drawStar,
  drawSun,
  easeInOut,
  easeOutBack,
  hash,
  type ManPose,
} from "./draw";
import { Particles, sparklePath } from "./particles";
import type { Sfx } from "./audio";

export interface GameCallbacks {
  onState: (s: GameState) => void;
  onAnnounce: (msg: string) => void;
}

interface View {
  cw: number;
  ch: number;
  dpr: number;
  scale: number;
  offY: number;
  W: number; // visible world width
  topY: number; // world y at the top of the screen
  bottomY: number; // world y at the bottom of the screen
}

interface Flake {
  x: number;
  y: number;
  s: number;
  v: number;
  ph: number;
}

const MAN_SCALE = 0.95;
const WALK_SPEED = 190;
const BUMP_SPEED = 400;
const GIFTS = [
  { dx: -42, y: 526, c: "#ff6fb5", r: "#ffffff", s: 1.05 },
  { dx: 52, y: 528, c: "#3fb6f0", r: "#ffd23f", s: 0.9 },
  { dx: 160, y: 522, c: "#7be07b", r: "#ff4d5e", s: 1.0 },
];

export class Game {
  private ctx: CanvasRenderingContext2D;
  private v: View = { cw: 1, ch: 1, dpr: 1, scale: 1, offY: 0, W: MIN_VIEW_W, topY: 0, bottomY: 600 };
  private raf = 0;
  private last = 0;
  private t = 0;
  private ro: ResizeObserver;
  private mq: MediaQueryList;
  private reduced: boolean;
  private particles = new Particles();
  private flakes: Flake[] = [];
  private disposed = false;

  // state
  private phase: Phase = "title";
  private manX = MAN_START_X;
  private manDisplayX = MAN_START_X;
  private stride = 0;
  private moving = 0;
  private holding = false;
  private bumpV = 0;
  private hopT = 1;
  private idle = 0;
  private noteStep = 0;
  private footTimer = 0;
  private cam = 0;
  private balls = 0;
  private rollTaps = 0;
  private rollR: number = BALL_MIN_R[0];
  private rollRot = 0;
  private rollSquash = 0;
  private pushLean = 0;
  private manSquash = 0;
  private cheerT = 0;
  private lift: { t: number; r: number; idx: number } | null = null;
  private items = new Set<ItemKind>();
  private itemAge = new Map<ItemKind, number>();
  private snowSquash = 0;
  private sunBoost = 0;
  private rainbow = 0;
  private fade = 0;
  private treeShake = new Map<number, number>();
  private hintAlpha = 0;
  private handT = 0;

  // celebration
  private cT = 0;
  private santa: "none" | "sleigh" | "falling" | "landed" = "none";
  private santaY = 0;
  private santaVy = 0;
  private santaBounced = false;
  private santaPop = 0;
  private santaSquash = 0;
  private hoT = 99;
  private hoCool = 0;
  private landT = 0;
  private sleigh = { x: 0, y: 0 };
  private sleighOn = false;
  private jingleT = 0;
  private confettiT = 0;
  private giftsAt = -1;
  private doneSent = false;

  private published = "";

  private canvas: HTMLCanvasElement;
  private cb: GameCallbacks;
  private sfx: Sfx;

  constructor(canvas: HTMLCanvasElement, cb: GameCallbacks, sfx: Sfx) {
    this.canvas = canvas;
    this.cb = cb;
    this.sfx = sfx;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    this.mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reduced = this.mq.matches;
    this.applyMotion();
    this.mq.addEventListener("change", this.onMotion);

    for (let i = 0; i < 90; i++) {
      this.flakes.push({ x: Math.random(), y: Math.random(), s: 1.5 + Math.random() * 3.5, v: 0.03 + Math.random() * 0.06, ph: Math.random() * TAU });
    }

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    this.cam = this.camFor();

    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointercancel", this.onPointerUp);
    canvas.addEventListener("lostpointercapture", this.onPointerUp);
    canvas.addEventListener("keydown", this.onKeyDown);
    canvas.addEventListener("keyup", this.onKeyUp);
    canvas.addEventListener("blur", this.onBlur);
    canvas.addEventListener("contextmenu", this.onContext);

    this.publish();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.mq.removeEventListener("change", this.onMotion);
    const c = this.canvas;
    c.removeEventListener("pointerdown", this.onPointerDown);
    c.removeEventListener("pointerup", this.onPointerUp);
    c.removeEventListener("pointercancel", this.onPointerUp);
    c.removeEventListener("lostpointercapture", this.onPointerUp);
    c.removeEventListener("keydown", this.onKeyDown);
    c.removeEventListener("keyup", this.onKeyUp);
    c.removeEventListener("blur", this.onBlur);
    c.removeEventListener("contextmenu", this.onContext);
  }

  /* ---------------------------------------------------------------------- */
  /* Public API                                                             */
  /* ---------------------------------------------------------------------- */

  start(): void {
    if (this.phase !== "title") return;
    this.sfx.unlock();
    this.sfx.fanfare();
    this.phase = "walk";
    this.idle = 0;
    this.sparkleBurst(this.manX + 20, FEET_Y - 70, 16, 150, 11);
    this.cb.onAnnounce("Let's go home! Press and hold, or tap, to walk.");
    this.publish();
  }

  restart(): void {
    this.sfx.unlock();
    this.sfx.pop();
    this.particles.clear();
    this.phase = "walk";
    this.manX = MAN_START_X;
    this.manDisplayX = MAN_START_X;
    this.stride = 0;
    this.moving = 0;
    this.bumpV = 0;
    this.holding = false;
    this.idle = 0;
    this.balls = 0;
    this.rollTaps = 0;
    this.rollR = BALL_MIN_R[0];
    this.lift = null;
    this.items.clear();
    this.itemAge.clear();
    this.rainbow = 0;
    this.sunBoost = 0;
    this.santa = "none";
    this.sleighOn = false;
    this.giftsAt = -1;
    this.doneSent = false;
    this.cT = 0;
    this.cam = this.camFor();
    this.fade = this.reduced ? 0 : 1;
    this.sparkleBurst(this.manX + 20, FEET_Y - 70, 18, 160, 11);
    this.cb.onAnnounce("Let's walk home again! Press and hold, or tap, to walk.");
    this.publish();
  }

  addItem(kind: ItemKind): void {
    if (this.phase !== "decorate" || this.items.has(kind)) return;
    this.sfx.unlock();
    this.items.add(kind);
    this.itemAge.set(kind, 0);
    this.sfx.pop();
    this.sfx.chime(this.noteStep++ + 2);
    this.cheerT = 0.9;
    this.snowSquash = 1;
    const hy = STACK_Y[2];
    this.sparkleBurst(SNOW_X, hy - 6, 22, 200, 11);
    const names: Record<ItemKind, string> = { eyes: "Eyes and a smile!", nose: "A carrot nose!", hat: "A top hat!", scarf: "A cozy scarf!" };
    this.cb.onAnnounce(names[kind]);
    if (this.items.size >= ITEM_ORDER.length) this.beginCelebrate();
    else this.publish();
  }

  nextItem(): ItemKind | null {
    return ITEM_ORDER.find((k) => !this.items.has(k)) ?? null;
  }

  /* ---------------------------------------------------------------------- */
  /* Setup                                                                  */
  /* ---------------------------------------------------------------------- */

  private onMotion = (): void => {
    this.reduced = this.mq.matches;
    this.applyMotion();
  };

  private applyMotion(): void {
    this.particles.intensity = this.reduced ? 0.4 : 1;
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cw = Math.max(1, Math.round(rect.width));
    const ch = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    const trayH = clamp(ch * 0.15, 64, 96) + 12;
    const avail = Math.max(120, ch - trayH);
    const scale = Math.min(avail / (FIT_BOTTOM - FIT_TOP), cw / MIN_VIEW_W);
    const offY = avail - FIT_BOTTOM * scale;
    this.v = { cw, ch, dpr, scale, offY, W: cw / scale, topY: -offY / scale, bottomY: (ch - offY) / scale };
  }

  private camFor(): number {
    const W = this.v.W;
    return this.phase === "title" || this.phase === "walk" ? this.walkCam() : SNOW_X + 80 - Math.max(W, 560) / 2;
  }

  private walkCam(): number {
    const W = this.v.W;
    const follow = this.manDisplayX - W * 0.3;
    const fin = SNOW_X + 80 - Math.max(W, 560) / 2;
    const prog = clamp((this.manX - MAN_START_X) / (MAN_END_X - MAN_START_X), 0, 1);
    const b = easeInOut(clamp((prog - 0.55) / 0.45, 0, 1));
    return follow + (fin - follow) * b;
  }

  private publish(): void {
    const need = BALL_TAPS[Math.min(this.balls, 2)];
    const prog = clamp((this.manX - MAN_START_X) / (MAN_END_X - MAN_START_X), 0, 1);
    const s: GameState = {
      phase: this.phase,
      balls: this.balls,
      rollTaps: this.rollTaps,
      rollNeed: need,
      items: [...this.items],
      progress: Math.round(prog * 100),
    };
    const key = JSON.stringify(s);
    if (key === this.published) return;
    this.published = key;
    this.cb.onState(s);
  }

  /* ---------------------------------------------------------------------- */
  /* Input                                                                  */
  /* ---------------------------------------------------------------------- */

  private onContext = (e: Event): void => e.preventDefault();

  private onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    this.canvas.focus({ preventScroll: true });
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* not capturable, fine */
    }
    const r = this.canvas.getBoundingClientRect();
    this.tap(e.clientX - r.left, e.clientY - r.top, true);
  };

  private onPointerUp = (): void => {
    this.holding = false;
  };

  private onBlur = (): void => {
    this.holding = false;
  };

  private walkKey(k: string): boolean {
    return k === " " || k === "Enter" || k === "ArrowRight" || k === "d" || k === "D" || k === "ArrowUp" || k === "ArrowDown" || k === "ArrowLeft" || k === "w" || k === "a" || k === "s";
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!this.walkKey(e.key)) return;
    e.preventDefault();
    if (e.repeat) return;
    // keyboard "tap" lands on whatever is most interesting right now
    const x = this.screenX(this.phase === "walk" ? this.manDisplayX + 30 : SNOW_X);
    const y = this.screenY(FEET_Y - 90);
    this.tap(x, y, true);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (this.walkKey(e.key)) this.holding = false;
  };

  private screenX(wx: number): number {
    return (wx - this.cam) * this.v.scale;
  }
  private screenY(wy: number): number {
    return this.v.offY + wy * this.v.scale;
  }

  private tap(px: number, py: number, hold: boolean): void {
    this.sfx.unlock();
    this.idle = 0;
    const wx = px / this.v.scale + this.cam;
    const wy = (py - this.v.offY) / this.v.scale;

    // tapping the sun makes it giggle
    const sx = this.v.W * 0.8 + this.cam;
    const sy = this.sunY();
    if (Math.hypot(wx - sx, wy - sy) < 80) {
      this.sunBoost = 1;
      this.sparkleBurst(this.v.W * 0.8 + this.cam, sy, 26, 260, 12);
      this.sfx.chime(this.noteStep++ + 4);
    }
    this.shakeTrees(wx, wy);

    switch (this.phase) {
      case "title":
        this.sparkleBurst(wx, wy, 8, 120, 9);
        this.sfx.chime(this.noteStep++);
        break;
      case "walk":
        this.holding = hold;
        this.bumpV = BUMP_SPEED;
        this.hopT = 0;
        this.sfx.chime(this.noteStep++);
        this.sparkleBurst(wx, wy, 10, 150, 10);
        break;
      case "roll":
        this.sparkleBurst(wx, wy, 5, 110, 8);
        this.rollTap();
        break;
      case "decorate": {
        this.sparkleBurst(wx, wy, 6, 110, 8);
        const k = this.nextItem();
        if (k) this.addItem(k);
        break;
      }
      case "celebrate":
      case "done":
        this.sparkleBurst(wx, wy, 14, 200, 11);
        this.sfx.chime(this.noteStep++);
        this.rainbow = Math.min(1, this.rainbow + 0.1);
        this.confettiBurst(wx, wy - 30, 14);
        this.cheerT = 0.6;
        if (this.santa === "landed" && this.hoCool <= 0) this.santaSays();
        break;
    }
  }

  private shakeTrees(wx: number, wy: number): void {
    for (const tr of this.treesIn(wx - 120, wx + 120)) {
      if (Math.abs(wx - tr.x) < tr.h * 0.3 && wy < HORIZON_Y + 10 && wy > HORIZON_Y - tr.h) {
        this.treeShake.set(tr.i, 1);
        this.particles.burst(tr.x, HORIZON_Y - tr.h * 0.6, 16, { kind: "dot", colors: ["#ffffff", "#eaf6ff"], speed: 70, size: 4, gravity: 160, life: 1.1 });
        this.sparkleBurst(tr.x, HORIZON_Y - tr.h * 0.7, 6, 90, 9);
        this.sfx.jingle();
      }
    }
  }

  private rollTap(): void {
    if (this.lift) return;
    const idx = this.balls;
    const need = BALL_TAPS[idx];
    this.rollTaps++;
    this.rollSquash = 1;
    this.pushLean = 1;
    this.rollRot += 0.9;
    this.sfx.squish();
    this.sfx.chime(this.noteStep++ + idx);
    this.particles.burst(ROLL_X, FEET_Y - 4, 8, { kind: "dot", colors: ["#ffffff", "#dff0ff"], speed: 80, size: 4, gravity: 200, life: 0.7, spread: Math.PI, angle: -Math.PI / 2 });
    this.sparkleBurst(ROLL_X, FEET_Y - this.rollR, 8, 130, 9);
    if (this.rollTaps >= need) {
      this.lift = { t: 0, r: BALL_R[idx], idx };
      this.sfx.whoosh();
      this.cheerT = 0.9;
      this.cb.onAnnounce(idx === 0 ? "Big snowball! Up it goes!" : idx === 1 ? "Middle snowball! Up it goes!" : "Snowball head! Up it goes!");
    }
    this.publish();
  }

  /* ---------------------------------------------------------------------- */
  /* Effects                                                                */
  /* ---------------------------------------------------------------------- */

  private sparkleBurst(x: number, y: number, n: number, speed: number, size: number): void {
    this.particles.burst(x, y, n, { kind: "star", speed, size, gravity: 60, life: 1.0 });
    this.particles.burst(x, y, Math.ceil(n / 2), { kind: "dot", speed: speed * 0.8, size: 3.2, gravity: 40, life: 0.8 });
  }

  private confettiBurst(x: number, y: number, n: number): void {
    this.particles.burst(x, y, n, {
      kind: "confetti",
      speed: 300,
      size: 12,
      gravity: 380,
      life: 2.4,
      spread: Math.PI * 1.1,
      angle: -Math.PI / 2,
      drag: 1.6,
    });
  }

  private sunY(): number {
    return this.v.topY + 105 / this.v.scale;
  }

  private hoverY(): number {
    return Math.min(this.v.topY + 170 / this.v.scale, 200);
  }

  private santaSays(): void {
    this.hoT = 0;
    this.hoCool = 3;
    this.sfx.hoho();
    this.sparkleBurst(SANTA_X, FEET_Y - 100, 24, 230, 12);
    this.confettiBurst(SANTA_X, FEET_Y - 120, 26);
    this.santaSquash = 1;
  }

  /* ---------------------------------------------------------------------- */
  /* Scenery helpers                                                        */
  /* ---------------------------------------------------------------------- */

  private treesIn(from: number, to: number): Array<{ i: number; x: number; h: number }> {
    const sp = 150;
    const out: Array<{ i: number; x: number; h: number }> = [];
    for (let i = Math.floor((from - 120) / sp); i <= Math.ceil((to + 120) / sp); i++) {
      if (hash(i * 3.7) < 0.22) continue;
      const x = i * sp + hash(i * 1.9) * sp * 0.8;
      if (x > SNOW_X - 320 && x < SNOW_X + 370) continue;
      out.push({ i, x, h: 95 + hash(i * 5.3) * 70 });
    }
    return out;
  }

  /* ---------------------------------------------------------------------- */
  /* Update                                                                 */
  /* ---------------------------------------------------------------------- */

  private frame = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.t += dt;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number): void {
    const calm = this.reduced;
    this.idle += dt;
    this.hoCool -= dt;
    this.hoT += dt;
    this.cheerT = Math.max(0, this.cheerT - dt);
    this.manSquash = Math.max(0, this.manSquash - dt * 4);
    this.rollSquash = Math.max(0, this.rollSquash - dt * 5);
    this.pushLean = Math.max(0, this.pushLean - dt * 3);
    this.snowSquash = Math.max(0, this.snowSquash - dt * 4);
    this.santaSquash = Math.max(0, this.santaSquash - dt * 4);
    this.sunBoost = Math.max(0, this.sunBoost - dt * 1.2);
    this.fade = Math.max(0, this.fade - dt * 1.4);
    this.hopT = Math.min(1, this.hopT + dt / 0.35);
    this.santaPop = Math.min(1, this.santaPop + dt / 0.5);
    this.handT += dt;
    for (const [k, v] of this.treeShake) {
      const n = v - dt * 1.4;
      if (n <= 0) this.treeShake.delete(k);
      else this.treeShake.set(k, n);
    }
    for (const [k, v] of this.itemAge) this.itemAge.set(k, v + dt);

    // gentle ambient sparkles on the snow
    if (!calm || Math.random() < 0.3) {
      if (Math.random() < dt * 5) {
        const x = this.cam + Math.random() * this.v.W;
        const y = HORIZON_Y + 12 + Math.random() * (this.v.bottomY - HORIZON_Y - 20);
        this.particles.burst(x, y, 1, { kind: "star", speed: 6, size: 6, gravity: -8, life: 0.9 });
      }
    }

    // hint fade
    const wantHint = (this.phase === "walk" || this.phase === "roll") && this.idle > 1.4 && !this.lift;
    this.hintAlpha += ((wantHint ? 1 : 0) - this.hintAlpha) * Math.min(1, dt * 6);

    // chimney hearts / smoke
    if (Math.random() < dt * 1.2 && this.phase !== "title") {
      this.particles.burst(HOUSE_X + 49, HORIZON_Y - 175, 1, { kind: "puff", colors: ["#ffffff"], speed: 12, size: 11, gravity: -22, life: 2.2, spread: 0.5, angle: -Math.PI / 2 });
    }

    switch (this.phase) {
      case "title":
        this.moving = 0;
        break;
      case "walk":
        this.updateWalk(dt);
        break;
      case "roll":
        this.updateRoll(dt);
        break;
      case "decorate":
        this.moving *= 0.8;
        this.manDisplayX += (ROLL_X - 56 - this.manDisplayX) * Math.min(1, dt * 3);
        break;
      case "celebrate":
      case "done":
        this.updateCelebrate(dt);
        break;
    }

    // camera
    const target = this.phase === "title" || this.phase === "walk" ? this.walkCam() : this.camFor();
    this.cam += (target - this.cam) * Math.min(1, dt * (this.phase === "walk" ? 14 : 4));

    this.particles.update(dt);
    for (const f of this.flakes) {
      f.y += f.v * dt * (calm ? 0.4 : 1) * (0.6 + f.s * 0.2);
      f.x += Math.sin(this.t * 0.8 + f.ph) * 0.01 * dt * (calm ? 0.3 : 1);
      if (f.y > 1.03) {
        f.y = -0.03;
        f.x = Math.random();
      }
    }
    this.publish();
  }

  private updateWalk(dt: number): void {
    let v = 0;
    if (this.holding) v = WALK_SPEED;
    else if (this.idle > 6) v = 60; // a gentle stroll if nobody is tapping, so nobody gets stuck
    v += this.bumpV;
    this.bumpV *= Math.exp(-4.2 * dt);
    if (this.bumpV < 4) this.bumpV = 0;
    this.manX = Math.min(MAN_END_X, this.manX + v * dt);
    this.manDisplayX = this.manX;
    const m = clamp(v / 120, 0, 1);
    this.moving += (m - this.moving) * Math.min(1, dt * 10);
    this.stride += v * dt * 0.055;

    this.footTimer -= dt;
    if (v > 40 && this.footTimer <= 0) {
      this.footTimer = 0.1;
      this.particles.burst(this.manX - 12, FEET_Y - 4, 2, { kind: "star", speed: 40, size: 7, gravity: -10, life: 0.7, spread: 2, angle: Math.PI });
      this.particles.burst(this.manX - 12, FEET_Y - 2, 1, { kind: "dot", colors: ["#ffffff"], speed: 40, size: 4, gravity: 40, life: 0.6, spread: 2, angle: -Math.PI * 0.8 });
    }
    if (this.manX >= MAN_END_X - 0.5) {
      this.phase = "roll";
      this.moving = 0;
      this.holding = false;
      this.idle = 0;
      this.sfx.fanfare();
      this.sparkleBurst(this.manX + 30, FEET_Y - 80, 26, 220, 12);
      this.cheerT = 1;
      this.cb.onAnnounce("We made it! Tap to roll a snowball.");
    }
  }

  private updateRoll(dt: number): void {
    const idx = Math.min(this.balls, 2);
    const need = BALL_TAPS[idx];
    const tgt = BALL_MIN_R[idx] + (BALL_R[idx] - BALL_MIN_R[idx]) * (this.rollTaps / need);
    this.rollR += (tgt - this.rollR) * Math.min(1, dt * 9);
    const manTarget = Math.max(SNOW_X - 165, ROLL_X - this.rollR - 38);
    this.manDisplayX += (manTarget - this.manDisplayX) * Math.min(1, dt * 4);
    this.moving *= 0.8;

    if (this.lift) {
      const l = this.lift;
      l.t += dt / 0.85;
      if (l.t >= 1) {
        this.lift = null;
        this.balls++;
        this.rollTaps = 0;
        this.snowSquash = 1;
        const y = STACK_Y[l.idx];
        this.sparkleBurst(SNOW_X, y, 24, 220, 12);
        this.sfx.pop();
        this.sfx.chime(this.noteStep++ + 3);
        if (this.balls >= 3) {
          this.phase = "decorate";
          this.idle = 0;
          this.cb.onAnnounce("Snowman time! Tap the pictures to dress him up.");
        } else {
          this.rollR = BALL_MIN_R[this.balls];
          this.cb.onAnnounce(this.balls === 1 ? "Now roll the middle snowball!" : "Now roll the snowball head!");
        }
        this.publish();
      }
    }
  }

  private beginCelebrate(): void {
    this.phase = "celebrate";
    this.cT = 0;
    this.santa = "none";
    this.sleighOn = false;
    this.giftsAt = -1;
    this.doneSent = false;
    this.landT = 0;
    this.sfx.fanfare();
    this.sunBoost = 1;
    this.rainbow = 0.001;
    const hy = STACK_Y[2];
    this.sparkleBurst(SNOW_X, hy, 50, 360, 14);
    this.sparkleBurst(SNOW_X, STACK_Y[1], 40, 340, 14);
    this.confettiBurst(SNOW_X, hy - 40, 40);
    this.cheerT = 3;
    this.cb.onAnnounce("The snowman is done! Hooray! Someone is coming...");
    this.publish();
  }

  private updateCelebrate(dt: number): void {
    this.cT += dt;
    const t = this.cT;
    this.manDisplayX += (SNOW_X - 130 - this.manDisplayX) * Math.min(1, dt * 3);
    this.rainbow = Math.min(1, this.rainbow + dt * 0.5);

    // confetti shower
    this.confettiT -= dt;
    if (this.confettiT <= 0 && t < 9) {
      this.confettiT = this.reduced ? 0.25 : 0.07;
      const x = this.cam + Math.random() * this.v.W;
      this.particles.burst(x, this.v.topY - 10, 1, { kind: "confetti", speed: 30, size: 11, gravity: 90, life: 5, spread: 0.6, angle: Math.PI / 2, drag: 0.4 });
    }

    const T_SLEIGH = 1.3;
    const T_DROP = 4.1;
    const hy = this.hoverY();
    const hoverX = this.cam + this.v.W * 0.3;

    if (this.reduced) {
      if (this.santa === "none" && t > T_SLEIGH) {
        this.santa = "landed";
        this.santaY = FEET_Y;
        this.santaPop = 0;
        this.onSantaLanded();
      }
    } else {
      if (t > T_SLEIGH && t < T_DROP) {
        if (!this.sleighOn) {
          this.sleighOn = true;
          this.santa = "sleigh";
          this.sfx.whoosh();
        }
        const u = easeInOut(clamp((t - T_SLEIGH) / (T_DROP - T_SLEIGH), 0, 1));
        const p0 = { x: this.cam + this.v.W + 460, y: hy - 70 };
        const p1 = { x: this.cam + this.v.W * 0.72, y: hy + 80 };
        const p2 = { x: SANTA_X + 30, y: hy };
        const a = (1 - u) * (1 - u);
        const b = 2 * (1 - u) * u;
        const c = u * u;
        this.sleigh.x = a * p0.x + b * p1.x + c * p2.x;
        this.sleigh.y = a * p0.y + b * p1.y + c * p2.y;
        this.jingleT -= dt;
        if (this.jingleT <= 0) {
          this.jingleT = 0.45;
          this.sfx.jingle();
        }
      } else if (t >= T_DROP && this.sleighOn) {
        const u = easeInOut(clamp((t - T_DROP) / 2.2, 0, 1));
        this.sleigh.x = SANTA_X + 30 + (hoverX - (SANTA_X + 30)) * u;
        this.sleigh.y = hy + Math.sin(t * 2) * 6;
        if (this.santa === "sleigh") {
          this.santa = "falling";
          this.santaY = this.sleigh.y + 14;
          this.santaVy = 0;
          this.santaBounced = false;
          this.sfx.pop();
        }
        if (u >= 1) this.sleigh.x = hoverX;
      }
      if (this.sleighOn && t > T_SLEIGH) {
        // sparkle trail behind the reindeer
        if (Math.random() < dt * 40) {
          this.particles.burst(this.sleigh.x + 60, this.sleigh.y + 10, 1, { kind: "star", speed: 40, size: 9, gravity: 60, life: 1, spread: 1.2, angle: 0 });
        }
      }
      if (this.santa === "falling") {
        this.santaVy += 1500 * dt;
        this.santaY += this.santaVy * dt;
        if (this.santaY >= FEET_Y) {
          this.santaY = FEET_Y;
          if (!this.santaBounced) {
            this.santaBounced = true;
            this.santaVy = -Math.min(260, this.santaVy * 0.28);
            this.onSantaLanded();
          } else {
            this.santa = "landed";
            this.santaVy = 0;
          }
        }
      }
    }

    if (this.santa === "landed") this.landT += dt;

    // presents pop out around the snowman
    if (this.santa !== "none" && this.santa !== "sleigh" && this.giftsAt < 0 && this.landT > 0.6) {
      this.giftsAt = t;
      this.sfx.pop();
      for (const g of GIFTS) this.sparkleBurst(SNOW_X + g.dx, g.y - 20, 14, 180, 11);
    }

    if (!this.doneSent && this.santa === "landed" && this.landT > 1.6) {
      this.doneSent = true;
      this.phase = "done";
      this.cb.onAnnounce("Santa says Ho ho ho! You did it! Press Play again to do it all again.");
      this.publish();
    }
  }

  private onSantaLanded(): void {
    this.santaPop = 0;
    this.santaSquash = 1;
    this.hoT = 0;
    this.hoCool = 3;
    this.sfx.hoho();
    this.sparkleBurst(SANTA_X, FEET_Y - 20, 40, 300, 13);
    this.confettiBurst(SANTA_X, FEET_Y - 80, 40);
    this.sunBoost = 1;
    this.cheerT = 3;
  }

  /* ---------------------------------------------------------------------- */
  /* Render                                                                 */
  /* ---------------------------------------------------------------------- */

  private render(): void {
    const { ctx, v } = this;
    const calm = this.reduced;
    const cam = this.cam;
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);

    // sky (screen space)
    const horizonPx = v.offY + HORIZON_Y * v.scale;
    const sky = ctx.createLinearGradient(0, 0, 0, horizonPx);
    sky.addColorStop(0, "#4fc0ff");
    sky.addColorStop(0.55, "#a9e4ff");
    sky.addColorStop(1, "#fff1c4");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, v.cw, v.ch);

    // world space
    ctx.setTransform(v.dpr * v.scale, 0, 0, v.dpr * v.scale, 0, v.dpr * v.offY);
    ctx.translate(-cam, 0);
    const W = v.W;
    const bottom = v.bottomY + 4;

    // sun, rainbow, clouds (view space, tiny parallax)
    const sx = W * 0.8;
    const sy = this.sunY();
    ctx.save();
    ctx.translate(cam, 0);
    drawRainbow(ctx, W * 0.42, HORIZON_Y + 10, Math.min(W * 0.46, 360), 0.2 + this.rainbow * 0.5);
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const speed = calm ? 0 : 6 + i * 2;
      const span = W + 400;
      const px = (((hash(i * 9.1) * span + this.t * speed - cam * 0.08) % span) + span) % span - 200;
      const py = this.v.topY + 40 / v.scale + hash(i * 4.3) * Math.max(140, (HORIZON_Y - 120 - this.v.topY) * 0.7);
      ctx.save();
      ctx.translate(cam, 0);
      drawCloud(ctx, px, py, 0.7 + hash(i * 2.2) * 0.7);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cam, 0);
    drawSun(ctx, sx, sy, 46, this.t, this.sunBoost, calm);
    ctx.restore();

    // far ridges
    drawRidge(ctx, cam, cam + W, -cam * 0.85, 462, 110, 0.0065, 1.3, "#cfe5fa", bottom);
    drawRidge(ctx, cam, cam + W, -cam * 0.7, 472, 56, 0.011, 4.1, "#e0f0fd", bottom);
    drawRidge(ctx, cam, cam + W, -cam * 0.55, 476, 26, 0.016, 7.7, "#eef7ff", bottom);

    // far trees and cottages
    {
      const f = 0.45;
      const from = cam * f;
      const to = from + W;
      for (let i = Math.floor(from / 90) - 1; i <= Math.ceil(to / 90) + 1; i++) {
        if (hash(i * 8.8) < 0.35) continue;
        const x = i * 90 + hash(i * 2.7) * 60 - from + cam;
        drawPine(ctx, x, HORIZON_Y + 3, 44 + hash(i * 3.3) * 34, 0, "#4b9fa0", "#63b3ac");
      }
      for (let i = Math.floor(from / 640) - 1; i <= Math.ceil(to / 640) + 1; i++) {
        const x = i * 640 + 200 + hash(i * 6.1) * 200 - from + cam;
        drawCottage(ctx, x, HORIZON_Y + 4, 0.9, "#f3c58e");
      }
    }

    // ground
    drawRidge(ctx, cam, cam + W, 0, 484, 7, 0.02, 2.2, "#ffffff", bottom + 40);
    const gg = ctx.createLinearGradient(0, HORIZON_Y, 0, bottom);
    gg.addColorStop(0, "#ffffff");
    gg.addColorStop(1, "#d6ebff");
    ctx.fillStyle = gg;
    ctx.fillRect(cam - 20, HORIZON_Y + 12, W + 40, bottom - HORIZON_Y);
    // path
    ctx.fillStyle = "rgba(170,205,235,0.28)";
    ctx.beginPath();
    ctx.moveTo(cam - 10, FEET_Y + 6);
    for (let x = cam - 10; x <= cam + W + 10; x += 24) ctx.lineTo(x, FEET_Y + 6 + Math.sin(x * 0.02) * 3);
    for (let x = cam + W + 10; x >= cam - 10; x -= 24) ctx.lineTo(x, FEET_Y + 36 + Math.sin(x * 0.017 + 1) * 4);
    ctx.closePath();
    ctx.fill();

    // glints
    {
      const cell = 80;
      for (let i = Math.floor(cam / cell) - 1; i <= Math.ceil((cam + W) / cell); i++) {
        for (let j = 0; j < 2; j++) {
          const k = i * 2 + j;
          const x = i * cell + hash(k * 1.3) * cell;
          const y = HORIZON_Y + 16 + hash(k * 2.9) * (bottom - HORIZON_Y - 20);
          const tw = calm ? 0.8 : Math.max(0, Math.sin(this.t * 2.2 + hash(k) * 12));
          if (tw < 0.05) continue;
          ctx.save();
          ctx.translate(x, y);
          sparklePath(ctx, 3 + hash(k * 7) * 5 * tw);
          ctx.fillStyle = hash(k * 4) > 0.6 ? "#ffe27a" : "#ffffff";
          ctx.globalAlpha = tw;
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // near trees
    for (const tr of this.treesIn(cam - 40, cam + W + 40)) {
      const sh = this.treeShake.get(tr.i) ?? 0;
      const sway = calm ? 0 : Math.sin(this.t * 1.2 + tr.i) * 0.012 + Math.sin(sh * 22) * 0.07 * sh;
      drawPine(ctx, tr.x, HORIZON_Y + 12, tr.h, sway, "#1f8a55", "#2fa86a");
    }

    // house
    ctx.save();
    ctx.translate(HOUSE_X, HORIZON_Y + 12);
    ctx.scale(0.92, 0.92);
    drawHouse(ctx, 0, 0, this.t, this.phase === "celebrate" || this.phase === "done" ? 1 : 0, calm);
    ctx.restore();

    // gifts
    if (this.giftsAt >= 0) {
      const a = clamp((this.cT - this.giftsAt) / 0.5, 0, 1);
      GIFTS.forEach((g, i) => {
        const s = easeOutBack(clamp(a * 1.3 - i * 0.15, 0, 1));
        drawGift(ctx, SNOW_X + g.dx, g.y, g.s * s, g.c, g.r);
      });
    }

    // snowman
    const celebrating = this.phase === "celebrate" || this.phase === "done";
    drawSnowman(ctx, {
      x: SNOW_X,
      balls: this.balls,
      items: this.items,
      itemAge: this.itemAge,
      t: this.t,
      sway: celebrating && !calm ? 1 : 0,
      squash: this.snowSquash,
      wave: celebrating && !calm ? 1 : 0,
    });

    // rolling / lifting snowball
    if (this.phase === "roll") {
      if (this.lift) {
        const l = this.lift;
        const u = easeInOut(clamp(l.t, 0, 1));
        const x = ROLL_X + (SNOW_X - ROLL_X) * u;
        const y0 = FEET_Y - l.r;
        const y1 = STACK_Y[l.idx];
        const y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 120;
        drawSnowball(ctx, x, y, l.r, this.rollRot + u * 6);
      } else {
        const sq = this.rollSquash * 0.1;
        ctx.save();
        ctx.translate(ROLL_X, FEET_Y);
        ctx.scale(1 + sq, 1 - sq);
        ctx.fillStyle = "rgba(60,100,150,0.2)";
        ctx.beginPath();
        ctx.ellipse(0, 1, this.rollR * 0.95, 6, 0, 0, TAU);
        ctx.fill();
        drawSnowball(ctx, 0, -this.rollR, this.rollR, this.rollRot);
        ctx.restore();
      }
    }

    // the man
    {
      let pose: ManPose = "idle";
      if (this.phase === "walk") pose = this.moving > 0.05 ? "walk" : "idle";
      else if (this.phase === "roll") pose = this.pushLean > 0.05 && !this.lift ? "push" : this.cheerT > 0 ? "cheer" : "idle";
      else if (this.phase === "decorate") pose = this.cheerT > 0 ? "cheer" : "idle";
      else if (celebrating) pose = this.cheerT > 0 && Math.floor(this.t * 2) % 2 === 0 ? "cheer" : "wave";
      const hop = this.phase === "walk" && !calm ? Math.sin(this.hopT * Math.PI) * 14 : this.cheerT > 0 && !calm ? Math.abs(Math.sin(this.t * 9)) * 10 : 0;
      drawMan(ctx, this.manDisplayX, FEET_Y, MAN_SCALE, {
        t: this.t,
        stride: this.stride,
        moving: this.moving,
        pose,
        squash: this.manSquash,
        hop,
        pushLean: this.phase === "roll" && !this.lift ? this.pushLean : 0,
      });
    }

    // Santa on the ground
    if (this.santa === "landed" || this.santa === "falling") {
      const pop = easeOutBack(this.santaPop);
      const ho = this.hoT < 1.2 ? Math.abs(Math.sin(this.hoT * (Math.PI / 0.36))) * (this.hoT < 1.1 ? 1 : 0) : 0;
      const hopY = this.santa === "landed" && this.hoT < 1.1 && !calm ? Math.abs(Math.sin(this.hoT * (Math.PI / 0.36))) * 8 : 0;
      drawSanta(ctx, SANTA_X, this.santaY - hopY, 1.05 * (this.santa === "landed" ? Math.max(0.01, pop) : 1), {
        t: this.t,
        wave: this.santa === "landed" ? 1 : 0.4,
        mouth: this.santa === "landed" ? ho : 0,
        squash: this.santaSquash,
      });
      if (this.santa === "landed" && this.hoT < 2.4) {
        const bp = easeOutBack(clamp(this.hoT / 0.3, 0, 1)) * (this.hoT > 2.1 ? clamp((2.4 - this.hoT) / 0.3, 0, 1) : 1);
        drawBubble(ctx, SANTA_X - 10, FEET_Y - 232, Math.max(0.01, bp) * 1.35, "HO HO HO!");
      }
    }

    // sleigh
    if (this.sleighOn) {
      ctx.save();
      ctx.translate(this.sleigh.x, this.sleigh.y);
      ctx.scale(-0.7, 0.7);
      drawSleigh(ctx, 0, 0, 1, this.t, this.santa === "sleigh", calm ? 0 : 1);
      ctx.restore();
    }

    // hints
    if (this.hintAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.hintAlpha;
      const press = Math.max(0, Math.sin(this.handT * 5.5));
      if (this.phase === "walk") {
        drawChevrons(ctx, this.manDisplayX + 38, FEET_Y - 62, 0.9, this.handT);
        drawHand(ctx, this.manDisplayX + 128, FEET_Y - 60 - (calm ? 0 : press * 6), 0.95, press, this.handT);
      } else if (this.phase === "roll") {
        drawHand(ctx, ROLL_X + 6, FEET_Y - this.rollR - (calm ? 0 : press * 6), 1, press, this.handT);
      }
      ctx.restore();
    }

    // foreground snow drifts (a little faster than the path, for depth)
    {
      const f = 1.25;
      const sc = cam * f;
      ctx.fillStyle = "#f4faff";
      ctx.beginPath();
      ctx.moveTo(cam - 10, bottom + 40);
      for (let x = cam - 10; x <= cam + W + 20; x += 20) {
        const wx = x - cam + sc;
        ctx.lineTo(x, FIT_BOTTOM + 8 - (Math.sin(wx * 0.011) * 0.5 + 0.5) * 22 - Math.sin(wx * 0.031 + 1) * 5);
      }
      ctx.lineTo(cam + W + 20, bottom + 40);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(160,200,235,0.55)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    this.particles.draw(ctx);

    // screen space overlays
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);

    // warm sunbeams
    const beam = ctx.createLinearGradient(v.cw, 0, v.cw * 0.2, v.ch * 0.8);
    beam.addColorStop(0, "rgba(255,244,190,0.28)");
    beam.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, v.cw, v.ch);

    // snowfall
    ctx.fillStyle = "#ffffff";
    for (const f of this.flakes) {
      ctx.globalAlpha = 0.55 + f.s * 0.1;
      ctx.beginPath();
      ctx.arc(f.x * v.cw, f.y * v.ch, f.s, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.drawHud();

    if (this.fade > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${this.fade})`;
      ctx.fillRect(0, 0, v.cw, v.ch);
    }
  }

  private drawHud(): void {
    const { ctx, v } = this;
    if (this.phase === "title") return;
    const left = 16;
    const y = 34;
    if (this.phase === "walk") {
      const w = Math.min(v.cw - 110, 320);
      const prog = clamp((this.manX - MAN_START_X) / (MAN_END_X - MAN_START_X), 0, 1);
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.roundRect(left, y - 8, w, 16, 8);
      ctx.fill();
      const g = ctx.createLinearGradient(left, 0, left + w, 0);
      g.addColorStop(0, "#ffd23f");
      g.addColorStop(1, "#ff6fb5");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(left, y - 8, Math.max(16, w * prog), 16, 8);
      ctx.fill();
      // little man marker
      const mx = left + Math.max(8, w * prog);
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(mx, y, 12, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      ctx.fillStyle = "#ffd9b3";
      ctx.beginPath();
      ctx.arc(mx, y + 2, 6, 0, TAU);
      ctx.fill();
      // house at the end
      const hx = left + w + 16;
      ctx.fillStyle = "#ffcf8a";
      ctx.fillRect(hx - 10, y - 3, 20, 14);
      ctx.fillStyle = "#d9534f";
      ctx.beginPath();
      ctx.moveTo(hx - 14, y - 2);
      ctx.lineTo(hx, y - 16);
      ctx.lineTo(hx + 14, y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#8a4b2a";
      ctx.fillRect(hx - 3, y + 3, 6, 8);
      ctx.restore();
    } else {
      const total = 3 + ITEM_ORDER.length;
      const filled = this.balls + this.items.size;
      for (let i = 0; i < total; i++) {
        const on = i < filled;
        const pulse = on && i === filled - 1 ? 1 + Math.sin(this.t * 6) * 0.12 * (this.reduced ? 0 : 1) : 1;
        drawStar(ctx, left + 14 + i * 32, y, 13 * pulse, on ? "#ffd23f" : "rgba(255,255,255,0.65)", on ? "#ff9f1c" : "rgba(255,255,255,0.9)");
      }
    }
  }
}

