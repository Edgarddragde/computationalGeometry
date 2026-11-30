import type { Drawable, Role, Step, Vec2 } from "@cg/geometry-core";

/** Role -> concrete colors. The core stays color-agnostic; this is the one map. */
const COLORS: Record<Role, string> = {
  input: "#8891a7",
  active: "#ffb020",
  accepted: "#3b82f6",
  rejected: "#ef4444",
  result: "#22c55e",
  selected: "#a855f7",
};

const roleOf = (d: { style?: { role?: Role } }): Role => d.style?.role ?? "input";

/**
 * Draws a Step onto a 2D canvas. Owns the world<->canvas transform and the
 * device-pixel-ratio resize (ported from the original draw.js).
 */
export class Renderer2D {
  private ctx: CanvasRenderingContext2D;
  private scale = 40; // pixels per world unit
  private origin: Vec2 = { x: 0, y: 0 }; // world point at canvas center

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context unavailable");
    this.ctx = ctx;
    this.resize();
  }

  get cssWidth() {
    return this.canvas.clientWidth;
  }
  get cssHeight() {
    return this.canvas.clientHeight;
  }

  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  worldToCanvas(p: Vec2): Vec2 {
    const cx = this.cssWidth / 2;
    const cy = this.cssHeight / 2;
    return {
      x: cx + (p.x - this.origin.x) * this.scale,
      y: cy - (p.y - this.origin.y) * this.scale,
    };
  }

  canvasToWorld(x: number, y: number): Vec2 {
    const cx = this.cssWidth / 2;
    const cy = this.cssHeight / 2;
    return {
      x: (x - cx) / this.scale + this.origin.x,
      y: (cy - y) / this.scale + this.origin.y,
    };
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);
  }

  private drawAxes(): void {
    const { ctx } = this;
    const o = this.worldToCanvas({ x: 0, y: 0 });
    ctx.strokeStyle = "#2a2f3a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, o.y);
    ctx.lineTo(this.cssWidth, o.y);
    ctx.moveTo(o.x, 0);
    ctx.lineTo(o.x, this.cssHeight);
    ctx.stroke();
  }

  private drawPoint(p: Vec2, color: string, emphasized: boolean): void {
    const c = this.worldToCanvas(p);
    const r = emphasized ? 7 : 4;
    this.ctx.beginPath();
    this.ctx.arc(c.x, c.y, r, 0, 2 * Math.PI);
    this.ctx.fillStyle = color;
    this.ctx.fill();
    if (emphasized) {
      this.ctx.lineWidth = 2;
      this.ctx.strokeStyle = "#fff";
      this.ctx.stroke();
    }
  }

  private drawPolyline(pts: Vec2[], color: string, closed: boolean): void {
    if (pts.length < 2) return;
    const { ctx } = this;
    ctx.beginPath();
    const first = this.worldToCanvas(pts[0]!);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < pts.length; i++) {
      const c = this.worldToCanvas(pts[i]!);
      ctx.lineTo(c.x, c.y);
    }
    if (closed) ctx.closePath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  private drawVector(tail: Vec2, head: Vec2, color: string, label: string | undefined, emphasized: boolean): void {
    const { ctx } = this;
    const a = this.worldToCanvas(tail);
    const b = this.worldToCanvas(head);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    ctx.lineWidth = emphasized ? 3 : 2;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    // shaft
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // arrowhead (skip if the vector is too short to read)
    if (len > 1) {
      const ux = dx / len;
      const uy = dy / len;
      const head1 = 10; // arrowhead length in px
      const head2 = 5; // half-width in px
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - ux * head1 - uy * head2, b.y - uy * head1 + ux * head2);
      ctx.lineTo(b.x - ux * head1 + uy * head2, b.y - uy * head1 - ux * head2);
      ctx.closePath();
      ctx.fill();
    }

    if (label) {
      ctx.fillStyle = color;
      ctx.font = "13px ui-monospace, monospace";
      ctx.fillText(label, (a.x + b.x) / 2 + 6, (a.y + b.y) / 2 - 6);
    }
  }

  /** ⊙ (out of screen) or ⊗ (into screen): the z-direction of a cross product. */
  private drawGlyph(at: Vec2, symbol: "out" | "into", color: string, label: string | undefined): void {
    const { ctx } = this;
    const c = this.worldToCanvas(at);
    const r = 11;
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, 2 * Math.PI);
    ctx.stroke();
    if (symbol === "out") {
      // filled center dot = arrow tip coming toward you
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      // X = arrow fletching going away from you
      const d = r * 0.6;
      ctx.beginPath();
      ctx.moveTo(c.x - d, c.y - d);
      ctx.lineTo(c.x + d, c.y + d);
      ctx.moveTo(c.x + d, c.y - d);
      ctx.lineTo(c.x - d, c.y + d);
      ctx.stroke();
    }
    if (label) {
      ctx.font = "13px ui-monospace, monospace";
      ctx.fillText(label, c.x + r + 4, c.y - r);
    }
  }

  render(step: Step | null): void {
    this.clear();
    this.drawAxes();
    if (!step) return;
    const hot = new Set(step.highlight ?? []);
    for (const d of step.scene) this.drawOne(d, hot.has(d.id));
  }

  private drawOne(d: Drawable, emphasized: boolean): void {
    const color = COLORS[roleOf(d)];
    switch (d.kind) {
      case "point":
        this.drawPoint(d.at, color, emphasized || roleOf(d) === "active");
        break;
      case "segment":
        this.drawPolyline([d.a, d.b], color, false);
        break;
      case "polyline":
        this.drawPolyline(d.pts, color, d.closed ?? false);
        break;
      case "vector":
        this.drawVector(d.tail, d.head, color, d.label, emphasized || roleOf(d) === "selected");
        break;
      case "glyph":
        this.drawGlyph(d.at, d.symbol, color, d.label);
        break;
    }
  }
}
