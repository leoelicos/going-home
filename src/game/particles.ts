import { STAR_COLORS } from "./constants";

export type ParticleKind = "star" | "dot" | "confetti" | "heart" | "puff";

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  gravity: number;
  drag: number;
}

export interface BurstOptions {
  kind?: ParticleKind;
  speed?: number;
  size?: number;
  life?: number;
  gravity?: number;
  colors?: readonly string[];
  spread?: number; // radians; default full circle
  angle?: number; // centre angle for spread
  drag?: number;
}

const MAX = 900;

function pick<T>(a: readonly T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}

export class Particles {
  private list: Particle[] = [];
  /** 1 normally, lower when the user prefers reduced motion. */
  intensity = 1;

  clear(): void {
    this.list.length = 0;
  }

  burst(x: number, y: number, n: number, o: BurstOptions = {}): void {
    const count = Math.max(1, Math.round(n * this.intensity));
    const spread = o.spread ?? Math.PI * 2;
    const angle = o.angle ?? 0;
    for (let i = 0; i < count; i++) {
      if (this.list.length >= MAX) this.list.shift();
      const a = angle + (Math.random() - 0.5) * spread;
      const s = (o.speed ?? 160) * (0.35 + Math.random() * 0.8);
      const life = (o.life ?? 1.1) * (0.7 + Math.random() * 0.6);
      this.list.push({
        kind: o.kind ?? "star",
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        max: life,
        size: (o.size ?? 9) * (0.6 + Math.random() * 0.8),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        color: pick(o.colors ?? STAR_COLORS),
        gravity: o.gravity ?? 120,
        drag: o.drag ?? 1.2,
      });
    }
  }

  update(dt: number): void {
    const l = this.list;
    for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i];
      p.life -= dt;
      if (p.life <= 0) {
        l[i] = l[l.length - 1];
        l.pop();
        continue;
      }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.list) {
      const k = p.life / p.max;
      const fade = Math.min(1, k * 2.2);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.max(0, fade);
      switch (p.kind) {
        case "star": {
          const s = p.size * Math.min(1, (1 - k) * 6) * (0.5 + k * 0.5);
          ctx.rotate(p.rot * 0.25);
          sparklePath(ctx, s);
          ctx.fillStyle = p.color;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.stroke();
          break;
        }
        case "dot":
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (0.4 + k * 0.6), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
          break;
        case "puff":
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (1.6 - k * 0.9), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, k * 0.55);
          ctx.fill();
          break;
        case "confetti":
          ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.rot * 1.7));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
          break;
        case "heart":
          ctx.rotate(Math.sin(p.rot) * 0.3);
          heartPath(ctx, p.size);
          ctx.fillStyle = p.color;
          ctx.fill();
          break;
      }
      ctx.restore();
    }
  }
}

/** A four-point sparkle centred on 0,0 with "radius" r. */
export function sparklePath(ctx: CanvasRenderingContext2D, r: number): void {
  const i = r * 0.28;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(i * 0.4, -i * 0.4, r, 0);
  ctx.quadraticCurveTo(i * 0.4, i * 0.4, 0, r);
  ctx.quadraticCurveTo(-i * 0.4, i * 0.4, -r, 0);
  ctx.quadraticCurveTo(-i * 0.4, -i * 0.4, 0, -r);
  ctx.closePath();
}

export function heartPath(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s * 0.95, 0, -s * 0.4);
  ctx.bezierCurveTo(s * 0.5, -s * 0.95, s, -s * 0.3, 0, s * 0.35);
  ctx.closePath();
}
