import type { Vec2 } from "./vec2.js";

/**
 * A complex number is a point in the plane: real part = x, imaginary = y.
 * We reuse Vec2 so complex visuals share the plane renderer directly.
 */
export type Complex = Vec2;

export const re = (z: Complex): number => z.x;
export const im = (z: Complex): number => z.y;

export const cAdd = (a: Complex, b: Complex): Complex => ({ x: a.x + b.x, y: a.y + b.y });
export const cSub = (a: Complex, b: Complex): Complex => ({ x: a.x - b.x, y: a.y - b.y });

/** (a + bi)(c + di) = (ac - bd) + (ad + bc)i */
export const cMul = (a: Complex, b: Complex): Complex => ({
  x: a.x * b.x - a.y * b.y,
  y: a.x * b.y + a.y * b.x,
});

export const cAbs = (z: Complex): number => Math.hypot(z.x, z.y);

/** 1 / z = conjugate(z) / |z|^2. Undefined at the origin. */
export const cInv = (z: Complex): Complex => {
  const d = z.x * z.x + z.y * z.y;
  return { x: z.x / d, y: -z.y / d };
};

export const cDiv = (a: Complex, b: Complex): Complex => cMul(a, cInv(b));

/** e^z = e^x (cos y + i sin y) */
export const cExp = (z: Complex): Complex => {
  const r = Math.exp(z.x);
  return { x: r * Math.cos(z.y), y: r * Math.sin(z.y) };
};

/** Linear interpolation between two complex numbers (used for the morph). */
export const cLerp = (a: Complex, b: Complex, t: number): Complex => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
