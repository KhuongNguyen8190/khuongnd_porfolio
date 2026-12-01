import { CanvasTexture, LinearFilter } from 'three';

interface TouchPoint {
  x: number;
  y: number;
  age: number;
  force: number;
}

/**
 * Decaying 2D pointer heat-trail CanvasTexture adapted from
 * brunoimbrizi/interactive-particles (`TouchTexture.js`).
 * Drives fluid pointer ripple dispersion across Three.js particle & shader planes.
 */
export class TouchTexture {
  public readonly size: number;
  public readonly maxAge: number;
  public readonly radius: number;
  public readonly texture: CanvasTexture;

  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly trail: TouchPoint[] = [];

  constructor(options?: { size?: number; maxAge?: number; radius?: number }) {
    this.size = options?.size ?? 96;
    this.maxAge = options?.maxAge ?? 96;
    this.radius = options?.radius ?? 0.16;

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.ctx = this.canvas.getContext('2d');

    if (this.ctx) {
      this.ctx.fillStyle = '#000000';
      this.ctx.fillRect(0, 0, this.size, this.size);
    }

    this.texture = new CanvasTexture(this.canvas);
    this.texture.minFilter = LinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.generateMipmaps = false;
  }

  public addTouch(point: { x: number; y: number }, minForce = 0.22): void {
    const x = Math.max(0, Math.min(1, point.x));
    const y = Math.max(0, Math.min(1, point.y));
    let force = minForce;

    const last = this.trail[this.trail.length - 1];
    if (last) {
      const dx = last.x - x;
      const dy = last.y - y;
      const distSq = dx * dx + dy * dy;
      force = Math.min(1, Math.max(minForce, Math.sqrt(distSq) * 14));
    }

    this.trail.push({ x, y, age: 0, force });
    if (this.trail.length > 48) {
      this.trail.shift();
    }
  }

  public update(deltaSec = 1 / 60): void {
    const ctx = this.ctx;
    if (!ctx) {
      return;
    }

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.size, this.size);

    const ageStep = Math.max(0.5, deltaSec * 60);
    for (let i = this.trail.length - 1; i >= 0; i -= 1) {
      const point = this.trail[i];
      point.age += ageStep;
      if (point.age > this.maxAge) {
        this.trail.splice(i, 1);
      }
    }

    for (let i = 0; i < this.trail.length; i += 1) {
      this.drawTouch(ctx, this.trail[i]);
    }

    this.texture.needsUpdate = true;
  }

  public clear(): void {
    this.trail.length = 0;
    if (this.ctx) {
      this.ctx.fillStyle = '#000000';
      this.ctx.fillRect(0, 0, this.size, this.size);
      this.texture.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.trail.length = 0;
    this.texture.dispose();
  }

  private drawTouch(ctx: CanvasRenderingContext2D, point: TouchPoint): void {
    const posX = point.x * this.size;
    const posY = (1 - point.y) * this.size;

    const fadePoint = 0.28;
    let intensity = 1;
    if (point.age < this.maxAge * fadePoint) {
      intensity = Math.sin((point.age / (this.maxAge * fadePoint)) * (Math.PI * 0.5));
    } else {
      const decayProgress = (point.age - this.maxAge * fadePoint) / (this.maxAge * (1 - fadePoint));
      intensity = Math.sin((1 - decayProgress) * (Math.PI * 0.5));
    }

    intensity *= point.force;
    const radius = Math.max(1, this.size * this.radius * intensity);

    const gradient = ctx.createRadialGradient(
      posX,
      posY,
      radius * 0.2,
      posX,
      posY,
      radius,
    );
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.12)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

    ctx.beginPath();
    ctx.fillStyle = gradient;
    ctx.arc(posX, posY, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
