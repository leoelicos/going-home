import { BALL_R, FEET_Y, type ItemKind } from "./constants";

export const TAU = Math.PI * 2;

export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function easeOutBack(t: number): number {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* -------------------------------------------------------------------------- */
/* Sky                                                                        */
/* -------------------------------------------------------------------------- */

export function drawSun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, boost: number, calm: boolean): void {
  const pulse = 1 + (calm ? 0 : Math.sin(t * 2) * 0.03) + boost * 0.25;
  const R = r * pulse;
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 3.6);
  glow.addColorStop(0, "rgba(255,244,170,0.95)");
  glow.addColorStop(0.35, "rgba(255,225,120,0.45)");
  glow.addColorStop(1, "rgba(255,225,120,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, R * 3.6, 0, TAU);
  ctx.fill();

  ctx.rotate(calm ? 0 : t * 0.25 + boost * 2);
  const rays = 14;
  for (let i = 0; i < rays; i++) {
    ctx.save();
    ctx.rotate((i / rays) * TAU);
    const long = i % 2 === 0;
    const len = R * (long ? 1.85 : 1.5) * (1 + boost * 0.3);
    ctx.beginPath();
    ctx.moveTo(-R * 0.17, -R * 1.12);
    ctx.lineTo(0, -len);
    ctx.lineTo(R * 0.17, -R * 1.12);
    ctx.closePath();
    ctx.fillStyle = long ? "#ffd23f" : "#ffe58a";
    ctx.fill();
    ctx.restore();
  }
  ctx.rotate(calm ? 0 : -(t * 0.25 + boost * 2));

  const body = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
  body.addColorStop(0, "#fff7b0");
  body.addColorStop(1, "#ffc928");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffae1a";
  ctx.stroke();

  // happy face
  const blink = Math.sin(t * 0.9) > 0.985 ? 0.15 : 1;
  ctx.fillStyle = "#7a3b00";
  ellipse(ctx, -R * 0.33, -R * 0.1, R * 0.09, R * 0.14 * blink);
  ctx.fill();
  ellipse(ctx, R * 0.33, -R * 0.1, R * 0.09, R * 0.14 * blink);
  ctx.fill();
  ctx.fillStyle = "rgba(255,120,150,0.55)";
  ellipse(ctx, -R * 0.52, R * 0.15, R * 0.15, R * 0.09);
  ctx.fill();
  ellipse(ctx, R * 0.52, R * 0.15, R * 0.15, R * 0.09);
  ctx.fill();
  ctx.strokeStyle = "#7a3b00";
  ctx.lineWidth = Math.max(2.5, R * 0.07);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, R * 0.05, R * 0.38, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function drawRainbow(ctx: CanvasRenderingContext2D, cx: number, base: number, radius: number, alpha: number): void {
  if (alpha <= 0.01) return;
  const colors = ["#ff5d6c", "#ff9f43", "#ffe066", "#7be07b", "#4cc9f0", "#7b8cff", "#c77dff"];
  const band = radius * 0.06;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = band + 0.5;
  ctx.lineCap = "butt";
  colors.forEach((c, i) => {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(cx, base, radius - i * band, Math.PI, TAU);
    ctx.stroke();
  });
  ctx.restore();
}

export function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.arc(-34, 8, 20, 0, TAU);
  ctx.arc(-8, -6, 28, 0, TAU);
  ctx.arc(24, 0, 24, 0, TAU);
  ctx.arc(46, 10, 16, 0, TAU);
  ctx.rect(-34, 8, 80, 18);
  ctx.fill();
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Scenery                                                                    */
/* -------------------------------------------------------------------------- */

export function drawRidge(
  ctx: CanvasRenderingContext2D,
  from: number,
  to: number,
  scroll: number,
  base: number,
  amp: number,
  freq: number,
  seed: number,
  fill: string,
  bottom: number,
): void {
  ctx.beginPath();
  ctx.moveTo(from, bottom);
  for (let x = from; x <= to + 16; x += 16) {
    const wx = x + scroll;
    const y = base - amp * (0.55 + 0.45 * Math.sin(wx * freq + seed)) - amp * 0.4 * Math.sin(wx * freq * 2.3 + seed * 2.1) - amp * 0.2 * Math.sin(wx * freq * 5.1 + seed * 3.7);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(to + 16, bottom);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawPine(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, sway: number, dark: string, light: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  const w = h * 0.52;
  ctx.fillStyle = "#7b4a2a";
  ctx.fillRect(-h * 0.04, -h * 0.2, h * 0.08, h * 0.2);
  for (let k = 0; k < 3; k++) {
    const bw = w * (1 - k * 0.24);
    const by = -h * 0.14 - k * h * 0.26;
    const th = h * 0.44;
    ctx.beginPath();
    ctx.moveTo(-bw / 2, by);
    ctx.lineTo(0, by - th);
    ctx.lineTo(bw / 2, by);
    ctx.closePath();
    ctx.fillStyle = k % 2 === 0 ? dark : light;
    ctx.fill();
    // snow on the branches
    ctx.beginPath();
    ctx.moveTo(-bw * 0.27, by - th * 0.46);
    ctx.lineTo(0, by - th);
    ctx.lineTo(bw * 0.27, by - th * 0.46);
    ctx.quadraticCurveTo(bw * 0.15, by - th * 0.38, 0, by - th * 0.5);
    ctx.quadraticCurveTo(-bw * 0.15, by - th * 0.36, -bw * 0.27, by - th * 0.46);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }
  ctx.restore();
}

export function drawCottage(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, tint: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = tint;
  ctx.fillRect(-30, -34, 60, 34);
  ctx.beginPath();
  ctx.moveTo(-38, -32);
  ctx.lineTo(0, -66);
  ctx.lineTo(38, -32);
  ctx.closePath();
  ctx.fillStyle = "#e8f4ff";
  ctx.fill();
  ctx.fillStyle = "#ffe27a";
  ctx.fillRect(-18, -24, 12, 12);
  ctx.fillRect(6, -24, 12, 12);
  ctx.restore();
}

export function drawHouse(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, glow: number, calm: boolean): void {
  ctx.save();
  ctx.translate(x, y);

  // warm glow on the snow
  const g = ctx.createRadialGradient(0, -20, 10, 0, -20, 190);
  g.addColorStop(0, `rgba(255,214,120,${0.45 + glow * 0.3})`);
  g.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-200, -200, 400, 260);

  // chimney
  ctx.fillStyle = "#b5533c";
  ctx.fillRect(40, -178, 26, 70);
  ctx.fillStyle = "#fff";
  rrect(ctx, 36, -184, 34, 12, 6);
  ctx.fill();

  // walls
  rrect(ctx, -92, -120, 184, 120, 8);
  ctx.fillStyle = "#ffcf8a";
  ctx.fill();
  ctx.strokeStyle = "#e3a35c";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(200,130,60,0.25)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-90, -120 + i * 20);
    ctx.lineTo(90, -120 + i * 20);
    ctx.stroke();
  }

  // roof
  ctx.beginPath();
  ctx.moveTo(-118, -112);
  ctx.lineTo(0, -192);
  ctx.lineTo(118, -112);
  ctx.closePath();
  ctx.fillStyle = "#d9534f";
  ctx.fill();
  // snow on roof (scalloped)
  ctx.beginPath();
  ctx.moveTo(-118, -112);
  ctx.lineTo(0, -192);
  ctx.lineTo(118, -112);
  for (let i = 0; i < 8; i++) {
    const px = 118 - (i + 0.5) * (236 / 8);
    ctx.quadraticCurveTo(px + 15, -96 - (i % 2) * 6, px - 0, -108);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#cfe6f7";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Christmas lights along the roof edge
  const cols = ["#ff5d6c", "#ffd23f", "#4cc9f0", "#7be07b", "#c77dff"];
  for (let i = 0; i < 11; i++) {
    const f = i / 10;
    const lx = -108 + f * 216;
    const ly = -104 + Math.sin(f * Math.PI * 5) * 3;
    const on = calm ? 1 : 0.6 + 0.4 * Math.sin(t * 3 + i * 1.3);
    ctx.globalAlpha = on;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.arc(lx, ly + 6, 4.5, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = on * 0.35;
    ctx.beginPath();
    ctx.arc(lx, ly + 6, 9, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // windows
  for (const wx of [-62, 62]) {
    rrect(ctx, wx - 22, -88, 44, 46, 6);
    const wg = ctx.createLinearGradient(0, -88, 0, -42);
    wg.addColorStop(0, "#fff6b0");
    wg.addColorStop(1, "#ffcf55");
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = "#a8643a";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx, -88);
    ctx.lineTo(wx, -42);
    ctx.moveTo(wx - 22, -65);
    ctx.lineTo(wx + 22, -65);
    ctx.stroke();
  }

  // door
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-24, -58);
  ctx.arc(0, -58, 24, Math.PI, TAU);
  ctx.lineTo(24, 0);
  ctx.closePath();
  ctx.fillStyle = "#8a4b2a";
  ctx.fill();
  ctx.strokeStyle = "#5d301a";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.arc(14, -30, 3.5, 0, TAU);
  ctx.fill();
  // wreath
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#2f9e57";
  ctx.beginPath();
  ctx.arc(0, -62, 11, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = "#ff4d5e";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(Math.cos(i * 1.7) * 11, -62 + Math.sin(i * 1.7) * 11, 2.6, 0, TAU);
    ctx.fill();
  }
  // step
  ctx.fillStyle = "#e9f4fd";
  rrect(ctx, -34, -2, 68, 8, 4);
  ctx.fill();
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Characters                                                                 */
/* -------------------------------------------------------------------------- */

export type ManPose = "idle" | "walk" | "push" | "wave" | "cheer";

export interface ManOpts {
  t: number;
  stride: number; // walk-cycle phase
  moving: number; // 0..1
  pose: ManPose;
  squash: number; // 0..1 little bounce
  hop: number; // px lifted
  pushLean: number; // 0..1
}

function limb(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, w: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.lineCap = "round";
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, len);
  ctx.stroke();
  ctx.restore();
}

export function drawMan(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, o: ManOpts): void {
  const bob = Math.abs(Math.sin(o.stride)) * 4 * o.moving;
  const breathe = Math.sin(o.t * 2.4) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // shadow
  ctx.fillStyle = "rgba(60,100,150,0.2)";
  ellipse(ctx, 0, 1, 28, 6);
  ctx.fill();

  ctx.translate(0, -o.hop);
  ctx.rotate(o.pushLean * 0.18);
  ctx.scale(1 + o.squash * 0.08, 1 - o.squash * 0.1);

  const sw = Math.sin(o.stride);

  // legs
  const hipY = -44 - bob * 0.5;
  limb(ctx, -7, hipY, o.moving > 0.05 ? sw * 0.7 : 0, 40, 13, "#35407f");
  limb(ctx, 7, hipY, o.moving > 0.05 ? -sw * 0.7 : 0, 40, 13, "#35407f");
  // boots
  const bootAt = (hx: number, ang: number): void => {
    ctx.save();
    ctx.translate(hx, hipY);
    ctx.rotate(ang);
    ctx.fillStyle = "#6b3f21";
    rrect(ctx, -8, 32, 21, 12, 5);
    ctx.fill();
    ctx.restore();
  };
  bootAt(-7, o.moving > 0.05 ? sw * 0.7 : 0);
  bootAt(7, o.moving > 0.05 ? -sw * 0.7 : 0);

  ctx.translate(0, -bob + breathe * 0.3);

  // back arm
  const shoulderY = -86;
  let armBack = -sw * 0.6 * o.moving;
  let armFront = sw * 0.6 * o.moving;
  if (o.pose === "push") {
    armBack = -1.35;
    armFront = -1.5 + Math.sin(o.t * 14) * 0.08 * o.pushLean;
  } else if (o.pose === "cheer") {
    armBack = Math.PI - 0.5 + Math.sin(o.t * 12) * 0.25;
    armFront = Math.PI + 0.5 - Math.sin(o.t * 12) * 0.25;
  } else if (o.pose === "wave") {
    armBack = 0.15;
    armFront = Math.PI - 0.45 + Math.sin(o.t * 11) * 0.45;
  } else if (o.moving < 0.05) {
    armBack = 0.12 + breathe * 0.02;
    armFront = -0.12 - breathe * 0.02;
  }
  const arm = (a: number, shade: string): void => {
    limb(ctx, 0, shoulderY, a, 30, 12, shade);
    ctx.save();
    ctx.translate(0, shoulderY);
    ctx.rotate(a);
    ctx.fillStyle = "#ff4d5e";
    ctx.beginPath();
    ctx.arc(0, 32, 7, 0, TAU);
    ctx.fill();
    ctx.restore();
  };
  arm(armBack, "#2563c9");

  // body / coat
  rrect(ctx, -22, -94, 44, 52, 16);
  ctx.fillStyle = "#3b82f6";
  ctx.fill();
  ctx.fillStyle = "#2f6fdc";
  rrect(ctx, -22, -52, 44, 10, 5);
  ctx.fill();
  ctx.fillStyle = "#ffd23f";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(8, -78 + i * 11, 2.6, 0, TAU);
    ctx.fill();
  }
  // scarf
  rrect(ctx, -20, -98, 40, 12, 6);
  ctx.fillStyle = "#ffd23f";
  ctx.fill();
  ctx.save();
  ctx.translate(-14, -90);
  ctx.rotate(0.15 + Math.sin(o.t * 5 + o.stride) * 0.1 * (0.3 + o.moving));
  rrect(ctx, -6, 0, 10, 24, 4);
  ctx.fillStyle = "#ffbf1f";
  ctx.fill();
  ctx.restore();

  arm(armFront, "#3b82f6");

  // head
  const headY = -114;
  ctx.fillStyle = "#ffd9b3";
  ctx.beginPath();
  ctx.arc(0, headY, 22, 0, TAU);
  ctx.fill();
  // ears
  ctx.beginPath();
  ctx.arc(-21, headY + 2, 5, 0, TAU);
  ctx.arc(21, headY + 2, 5, 0, TAU);
  ctx.fill();
  // cheeks
  ctx.fillStyle = "rgba(255,120,140,0.45)";
  ellipse(ctx, -12, headY + 8, 5, 3.4);
  ctx.fill();
  ellipse(ctx, 12, headY + 8, 5, 3.4);
  ctx.fill();
  // eyes
  const happy = o.pose === "cheer" || o.pose === "wave";
  ctx.strokeStyle = "#2b2230";
  ctx.fillStyle = "#2b2230";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  const blink = Math.sin(o.t * 1.3 + 2) > 0.985;
  for (const ex of [-8, 8]) {
    if (happy || blink) {
      ctx.beginPath();
      ctx.arc(ex, headY - 1, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, headY - 1, 2.8, 3.6);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(ex + 1, headY - 2.4, 1.1, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#2b2230";
    }
  }
  // nose + moustache + smile
  ctx.fillStyle = "#ff9d8a";
  ctx.beginPath();
  ctx.arc(0, headY + 5, 3.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#6b4226";
  ellipse(ctx, -5, headY + 10, 5.5, 2.8, -0.2);
  ctx.fill();
  ellipse(ctx, 5, headY + 10, 5.5, 2.8, 0.2);
  ctx.fill();
  ctx.strokeStyle = "#9b3d3d";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, headY + 9, happy ? 8 : 6, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  // beanie
  ctx.beginPath();
  ctx.arc(0, headY - 4, 23, Math.PI, TAU);
  ctx.closePath();
  ctx.fillStyle = "#22c55e";
  ctx.fill();
  rrect(ctx, -24, headY - 6, 48, 9, 4.5);
  ctx.fillStyle = "#16a34a";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, headY - 29, 7, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export interface SantaOpts {
  t: number;
  wave: number; // 0..1 how much he waves
  mouth: number; // 0..1 open ("ho!")
  sit?: boolean;
  squash?: number;
}

export function drawSanta(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, o: SantaOpts): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 + (o.squash ?? 0) * 0.1), s * (1 - (o.squash ?? 0) * 0.12));
  const breathe = Math.sin(o.t * 2.6) * 1.5;

  if (!o.sit) {
    ctx.fillStyle = "rgba(60,100,150,0.2)";
    ellipse(ctx, 0, 1, 34, 7);
    ctx.fill();
    // legs & boots
    ctx.fillStyle = "#d62839";
    rrect(ctx, -22, -42, 18, 36, 6);
    ctx.fill();
    rrect(ctx, 4, -42, 18, 36, 6);
    ctx.fill();
    ctx.fillStyle = "#2b2230";
    rrect(ctx, -26, -14, 26, 14, 6);
    ctx.fill();
    rrect(ctx, 0, -14, 26, 14, 6);
    ctx.fill();
  }

  const top = o.sit ? 0 : -breathe * 0.4;
  ctx.translate(0, top);

  // body
  const by = o.sit ? -50 : -100;
  rrect(ctx, -32, by, 64, o.sit ? 50 : 62, 22);
  ctx.fillStyle = "#e63946";
  ctx.fill();
  // fur trim down the front
  ctx.fillStyle = "#fff";
  rrect(ctx, -6, by + 2, 12, o.sit ? 48 : 58, 6);
  ctx.fill();
  if (!o.sit) {
    rrect(ctx, -32, by + 54, 64, 10, 5);
    ctx.fill();
    // belt
    ctx.fillStyle = "#2b2230";
    ctx.fillRect(-32, by + 34, 64, 11);
    ctx.fillStyle = "#ffd23f";
    rrect(ctx, -9, by + 31, 18, 17, 3);
    ctx.fill();
    ctx.fillStyle = "#2b2230";
    rrect(ctx, -4, by + 36, 8, 7, 2);
    ctx.fill();
  }
  // arms
  const armY = by + 14;
  const w = o.wave;
  // far arm (left side of screen)
  ctx.save();
  ctx.translate(-30, armY);
  ctx.rotate(0.35 + Math.sin(o.t * 2) * 0.05);
  rrect(ctx, -7, 0, 14, 34, 7);
  ctx.fillStyle = "#e63946";
  ctx.fill();
  ctx.fillStyle = "#fff";
  rrect(ctx, -8, 26, 16, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#2b2230";
  ctx.beginPath();
  ctx.arc(0, 38, 7, 0, TAU);
  ctx.fill();
  ctx.restore();
  // waving arm
  ctx.save();
  ctx.translate(30, armY);
  ctx.rotate(-0.35 - w * (2.2 + Math.sin(o.t * 9) * 0.35));
  rrect(ctx, -7, 0, 14, 34, 7);
  ctx.fillStyle = "#e63946";
  ctx.fill();
  ctx.fillStyle = "#fff";
  rrect(ctx, -8, 26, 16, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#2b2230";
  ctx.beginPath();
  ctx.arc(0, 38, 7, 0, TAU);
  ctx.fill();
  ctx.restore();

  // head
  const hy = by - 16;
  ctx.fillStyle = "#ffd9b3";
  ctx.beginPath();
  ctx.arc(0, hy, 22, 0, TAU);
  ctx.fill();
  // beard
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(-23, hy - 2);
  ctx.bezierCurveTo(-30, hy + 36, 30, hy + 36, 23, hy - 2);
  ctx.bezierCurveTo(14, hy + 6, -14, hy + 6, -23, hy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e3eef8";
  ctx.lineWidth = 2;
  ctx.stroke();
  // moustache
  ctx.fillStyle = "#fff";
  ellipse(ctx, -8, hy + 6, 9, 5, 0.25);
  ctx.fill();
  ellipse(ctx, 8, hy + 6, 9, 5, -0.25);
  ctx.fill();
  // mouth
  ctx.fillStyle = "#b3202f";
  ellipse(ctx, 0, hy + 14, 5.5, 2 + o.mouth * 6);
  ctx.fill();
  // nose
  ctx.fillStyle = "#ff8f8f";
  ctx.beginPath();
  ctx.arc(0, hy + 2, 5, 0, TAU);
  ctx.fill();
  // eyes
  ctx.strokeStyle = "#2b2230";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  for (const ex of [-9, 9]) {
    ctx.beginPath();
    ctx.arc(ex, hy - 6, 4.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,120,140,0.5)";
  ellipse(ctx, -15, hy + 2, 5, 3);
  ctx.fill();
  ellipse(ctx, 15, hy + 2, 5, 3);
  ctx.fill();
  // hat
  ctx.beginPath();
  ctx.moveTo(-23, hy - 10);
  ctx.bezierCurveTo(-24, hy - 40, 10, hy - 52, 34, hy - 30 + Math.sin(o.t * 3) * 2);
  ctx.bezierCurveTo(18, hy - 24, 22, hy - 14, 23, hy - 10);
  ctx.closePath();
  ctx.fillStyle = "#e63946";
  ctx.fill();
  ctx.fillStyle = "#fff";
  rrect(ctx, -26, hy - 17, 52, 12, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(34, hy - 28 + Math.sin(o.t * 3) * 2, 7, 0, TAU);
  ctx.fill();

  ctx.restore();
}

export function drawReindeer(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, gallop: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const g = Math.sin(t * 10) * gallop;
  ctx.strokeStyle = "#8a5a35";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  // legs
  const legs: Array<[number, number]> = [
    [-20, g],
    [-10, -g],
    [14, -g],
    [24, g],
  ];
  for (const [lx, a] of legs) {
    ctx.beginPath();
    ctx.moveTo(lx, 8);
    ctx.lineTo(lx + a * 14, 32 - Math.abs(a) * 6);
    ctx.stroke();
  }
  // body
  ctx.fillStyle = "#b97a45";
  ellipse(ctx, 0, 0, 36, 18);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ellipse(ctx, -2, 8, 22, 8);
  ctx.fill();
  // neck & head
  ctx.fillStyle = "#b97a45";
  ctx.beginPath();
  ctx.moveTo(22, -6);
  ctx.lineTo(44, -34);
  ctx.lineTo(54, -22);
  ctx.lineTo(34, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(52, -30, 13, 0, TAU);
  ctx.fill();
  // antlers
  ctx.strokeStyle = "#7a4a2a";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(48, -41);
  ctx.lineTo(42, -60);
  ctx.moveTo(45, -50);
  ctx.lineTo(36, -52);
  ctx.moveTo(54, -41);
  ctx.lineTo(60, -60);
  ctx.moveTo(57, -50);
  ctx.lineTo(66, -53);
  ctx.stroke();
  // eye
  ctx.fillStyle = "#2b2230";
  ctx.beginPath();
  ctx.arc(55, -33, 2.4, 0, TAU);
  ctx.fill();
  // red nose with glow
  const glow = ctx.createRadialGradient(64, -26, 1, 64, -26, 18);
  glow.addColorStop(0, "rgba(255,80,80,0.8)");
  glow.addColorStop(1, "rgba(255,80,80,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(64, -26, 18, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#ff3b3b";
  ctx.beginPath();
  ctx.arc(64, -26, 5.5, 0, TAU);
  ctx.fill();
  // harness bells
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.arc(26, -2, 4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawSleigh(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, santaIn: boolean, gallop: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // rope
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 6);
  ctx.quadraticCurveTo(110, 24, 160, 4);
  ctx.moveTo(160, 4);
  ctx.quadraticCurveTo(210, 20, 250, 4);
  ctx.stroke();
  drawReindeer(ctx, 175, 6, 0.9, t, gallop);
  drawReindeer(ctx, 255, 0, 0.9, t + 0.4, gallop);

  // sack of gifts
  ctx.fillStyle = "#a86a3b";
  ctx.beginPath();
  ctx.arc(34, -10, 24, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#4cc9f0";
  rrect(ctx, 24, -50, 20, 20, 4);
  ctx.fill();
  ctx.fillStyle = "#ff6fb5";
  rrect(ctx, 6, -42, 16, 16, 4);
  ctx.fill();

  if (santaIn) drawSanta(ctx, -10, 16, 0.62, { t, wave: 0.6, mouth: 0.2, sit: true });

  // sleigh body
  ctx.beginPath();
  ctx.moveTo(-62, -8);
  ctx.lineTo(60, -8);
  ctx.quadraticCurveTo(76, -12, 72, -34);
  ctx.quadraticCurveTo(66, -4, 52, 22);
  ctx.lineTo(-46, 22);
  ctx.quadraticCurveTo(-64, 18, -62, -8);
  ctx.closePath();
  ctx.fillStyle = "#e63946";
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 4;
  ctx.stroke();
  // runner
  ctx.strokeStyle = "#ffc928";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-70, 40);
  ctx.lineTo(60, 40);
  ctx.quadraticCurveTo(86, 40, 82, 18);
  ctx.moveTo(-40, 22);
  ctx.lineTo(-40, 40);
  ctx.moveTo(40, 22);
  ctx.lineTo(40, 40);
  ctx.stroke();
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Snowman                                                                    */
/* -------------------------------------------------------------------------- */

export function drawSnowball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.6, "#eaf5ff");
  g.addColorStop(1, "#b8d9f4");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#a6c8e6";
  ctx.stroke();
  // little rolling swirls so it looks like it turns
  ctx.save();
  ctx.rotate(rot);
  ctx.strokeStyle = "rgba(150,190,225,0.55)";
  ctx.lineWidth = Math.max(2, r * 0.05);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0.3, 1.5);
  ctx.moveTo(r * 0.3, -r * 0.3);
  ctx.arc(0, 0, r * 0.32, 3.4, 4.6);
  ctx.stroke();
  ctx.restore();
  // highlight
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ellipse(ctx, -r * 0.4, -r * 0.45, r * 0.18, r * 0.1, -0.6);
  ctx.fill();
  ctx.restore();
}

export const STACK_Y = [
  FEET_Y - BALL_R[0],
  FEET_Y - BALL_R[0] * 2 - BALL_R[1] + 14,
  FEET_Y - BALL_R[0] * 2 - BALL_R[1] * 2 - BALL_R[2] + 26,
] as const;

export interface SnowmanDraw {
  x: number;
  balls: number;
  items: ReadonlySet<ItemKind>;
  itemAge: Map<ItemKind, number>;
  t: number;
  sway: number; // happy wiggle amount
  squash: number;
  wave: number; // arm waving
}

export function drawSnowman(ctx: CanvasRenderingContext2D, d: SnowmanDraw): void {
  if (d.balls <= 0) return;
  ctx.save();
  ctx.translate(d.x, FEET_Y);
  ctx.rotate(Math.sin(d.t * 7) * 0.05 * d.sway);
  const sq = d.squash * 0.07 + Math.abs(Math.sin(d.t * 7)) * 0.05 * d.sway;
  ctx.scale(1 + sq, 1 - sq);
  ctx.translate(0, -FEET_Y);

  // shadow
  ctx.fillStyle = "rgba(60,100,150,0.2)";
  ellipse(ctx, 0, FEET_Y + 1, BALL_R[0] * 0.95, 8);
  ctx.fill();

  drawSnowball(ctx, 0, STACK_Y[0], BALL_R[0], 0);
  if (d.balls >= 2) {
    // arms behind the middle ball
    ctx.strokeStyle = "#7b4a2a";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const aw = Math.sin(d.t * 8) * d.wave;
    ctx.beginPath();
    ctx.moveTo(-32, STACK_Y[1] - 2);
    ctx.lineTo(-70, STACK_Y[1] - 30 - aw * 12);
    ctx.moveTo(-58, STACK_Y[1] - 22 - aw * 9);
    ctx.lineTo(-68, STACK_Y[1] - 12 - aw * 9);
    ctx.moveTo(32, STACK_Y[1] - 2);
    ctx.lineTo(70, STACK_Y[1] - 30 + aw * 12);
    ctx.moveTo(58, STACK_Y[1] - 22 + aw * 9);
    ctx.lineTo(68, STACK_Y[1] - 12 + aw * 9);
    ctx.stroke();
    drawSnowball(ctx, 0, STACK_Y[1], BALL_R[1], 0.5);
    // buttons
    ctx.fillStyle = "#2b2230";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, STACK_Y[1] - 14 + i * 14, 3.8, 0, TAU);
      ctx.fill();
    }
  }
  if (d.balls >= 3) {
    drawSnowball(ctx, 0, STACK_Y[2], BALL_R[2], 1.1);
    const hy = STACK_Y[2];
    const age = (k: ItemKind): number => d.itemAge.get(k) ?? 99;
    const drop = (k: ItemKind): number => {
      const a = clamp(age(k) / 0.55, 0, 1);
      return a >= 1 ? 0 : -(1 - easeOutBack(a)) * 90;
    };

    if (d.items.has("scarf")) {
      const dy = drop("scarf");
      const sy = hy + BALL_R[2] - 8 + dy;
      ctx.lineCap = "round";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#ff4d5e";
      ctx.beginPath();
      ctx.moveTo(-28, sy - 6);
      ctx.quadraticCurveTo(0, sy + 14, 28, sy - 6);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fff";
      for (let i = 0; i < 5; i++) {
        const f = (i + 0.5) / 5;
        const px = -28 + f * 56;
        const py = sy - 6 + Math.sin(f * Math.PI) * 10;
        ctx.beginPath();
        ctx.moveTo(px - 2, py - 6);
        ctx.lineTo(px + 2, py + 6);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(17, sy + 2);
      ctx.rotate(Math.sin(d.t * 3) * 0.12 + 0.1);
      rrect(ctx, -7, 0, 15, 40, 4);
      ctx.fillStyle = "#ff4d5e";
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(-7, 11, 15, 5);
      ctx.fillRect(-7, 26, 15, 5);
      ctx.restore();
    }

    if (d.items.has("eyes")) {
      const dy = drop("eyes");
      ctx.fillStyle = "#2b2230";
      for (const ex of [-10, 10]) {
        ctx.beginPath();
        ctx.arc(ex, hy - 7 + dy, 4.4, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "#fff";
      for (const ex of [-10, 10]) {
        ctx.beginPath();
        ctx.arc(ex + 1.3, hy - 8.6 + dy, 1.4, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "#2b2230";
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (0.2 + i * 0.15);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 13 * -1, hy + 6 + Math.sin(a) * 8 + dy, 2.2, 0, TAU);
        ctx.fill();
      }
    }

    if (d.items.has("nose")) {
      const dy = drop("nose");
      ctx.save();
      ctx.translate(0, hy + 2 + dy);
      ctx.beginPath();
      ctx.moveTo(-5, -3);
      ctx.lineTo(24, 4);
      ctx.lineTo(-5, 7);
      ctx.closePath();
      ctx.fillStyle = "#ff8a1f";
      ctx.fill();
      ctx.strokeStyle = "#d96a00";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(7, 5);
      ctx.moveTo(14, 2);
      ctx.lineTo(15, 5.5);
      ctx.stroke();
      ctx.restore();
    }

    if (d.items.has("hat")) {
      const dy = drop("hat");
      ctx.save();
      ctx.translate(0, hy - BALL_R[2] + 8 + dy);
      ctx.rotate(-0.08 + Math.sin(d.t * 6) * 0.02 * d.sway);
      ctx.fillStyle = "#2b2230";
      rrect(ctx, -19, -38, 38, 40, 5);
      ctx.fill();
      ellipse(ctx, 0, 2, 32, 6.5);
      ctx.fill();
      ctx.fillStyle = "#9b5de5";
      ctx.fillRect(-19, -10, 38, 9);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(-4, -10, 8, 9);
      // holly
      ctx.fillStyle = "#2f9e57";
      ellipse(ctx, 22, -2, 8, 3.5, -0.5);
      ctx.fill();
      ellipse(ctx, 26, 2, 8, 3.5, 0.4);
      ctx.fill();
      ctx.fillStyle = "#ff4d5e";
      ctx.beginPath();
      ctx.arc(24, 0, 3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Small extras                                                               */
/* -------------------------------------------------------------------------- */

export function drawGift(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, ribbon: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rrect(ctx, -18, -30, 36, 30, 4);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = ribbon;
  ctx.fillRect(-4, -30, 8, 30);
  ctx.fillRect(-18, -18, 36, 7);
  ctx.beginPath();
  ctx.ellipse(-7, -34, 8, 5, -0.5, 0, TAU);
  ctx.ellipse(7, -34, 8, 5, 0.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, text: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.font = "800 26px ui-rounded, 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width + 36;
  rrect(ctx, -w / 2, -26, w, 52, 26);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#e63946";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, 24);
  ctx.lineTo(0, 44);
  ctx.lineTo(10, 24);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.fillStyle = "#e63946";
  ctx.fillText(text, 0, 2);
  ctx.restore();
}

/** A friendly pointing hand with a tap ripple; `press` 0..1 animates the tap. */
export function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, press: number, t: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // ripple at the fingertip
  for (let i = 0; i < 2; i++) {
    const k = (t * 0.9 + i * 0.5) % 1;
    ctx.globalAlpha = (1 - k) * 0.7;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + k * 34, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.translate(0, press * 8);
  ctx.fillStyle = "#fff0dc";
  ctx.strokeStyle = "#e0a070";
  ctx.lineWidth = 3;
  rrect(ctx, -7, 0, 14, 40, 7);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, -22, 22, 44, 36, 14);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(-20, 36);
  ctx.rotate(-0.7);
  rrect(ctx, -6, -6, 12, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  rrect(ctx, -7, 0, 14, 28, 7);
  ctx.fill();
  ctx.restore();
}

export function drawChevrons(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * 5 - i * 0.9));
    ctx.globalAlpha = a;
    ctx.strokeStyle = "#ff6fb5";
    ctx.beginPath();
    ctx.moveTo(i * 24, -18);
    ctx.lineTo(i * 24 + 16, 0);
    ctx.lineTo(i * 24, 18);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

