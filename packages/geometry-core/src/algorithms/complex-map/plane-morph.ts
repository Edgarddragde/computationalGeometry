import { cLerp, type Complex } from "../../primitives/complex.js";
import type { Drawable, Step } from "../../step.js";
import type { ComplexFn } from "./functions.js";

export interface MorphOptions {
  fn: ComplexFn;
  /** Half-width of the square domain window, in world units. */
  extent?: number;
  /** Number of grid lines in each direction. */
  lines?: number;
  /** Samples along each grid line (higher = smoother bend). */
  samples?: number;
  /** Number of animation frames from t=0 (grid) to t=1 (image of f). */
  frames?: number;
}

interface GridLine {
  /** Original domain points z along this line. */
  z: Complex[];
  /** Precomputed images f(z), with nulls where f is undefined. */
  fz: (Complex | null)[];
  axis: "re" | "im"; // constant-real (vertical) or constant-imaginary (horizontal)
  /** True for the two lines through the origin (real & imaginary axes). */
  isAxis: boolean;
}

/**
 * Animate the complex plane bending under f(z). Each frame interpolates every
 * domain point z toward its image f(z) by a factor t in [0,1]:
 *
 *     p(t) = (1 - t) * z + t * f(z)
 *
 * At t=0 the scene is the plain grid; at t=1 it is the exact image of f. The
 * player consumes one frame per tick, so speed and scrubbing come for free.
 */
export function* planeMorph(opts: MorphOptions): Generator<Step> {
  const extent = opts.extent ?? 2;
  const lines = opts.lines ?? 9; // odd so a line falls on each axis
  const samples = opts.samples ?? 60;
  const frames = opts.frames ?? 40;

  const grid = buildGrid(extent, lines, samples, opts.fn);

  const sceneAt = (t: number): Drawable[] =>
    grid.map((line, i) => {
      const pts: Complex[] = [];
      for (let s = 0; s < line.z.length; s++) {
        const image = line.fz[s];
        // Where f is undefined, hold the point at its domain position.
        pts.push(image ? cLerp(line.z[s]!, image, t) : line.z[s]!);
      }
      return {
        kind: "polyline" as const,
        id: `grid${i}`,
        pts,
        style: { role: line.isAxis ? "result" : "accepted" },
      };
    });

  for (let f = 0; f <= frames; f++) {
    const t = f / frames;
    yield {
      description: `${opts.fn.label}: p(t) = (1−t)·z + t·f(z), t = ${t.toFixed(2)}`,
      scene: sceneAt(t),
    };
  }
}

function buildGrid(extent: number, lines: number, samples: number, fn: ComplexFn): GridLine[] {
  const out: GridLine[] = [];
  const step = (2 * extent) / (lines - 1);
  const sampleStep = (2 * extent) / (samples - 1);

  for (let i = 0; i < lines; i++) {
    const coord = -extent + i * step;
    const onAxis = Math.abs(coord) < 1e-9;

    // vertical line: real part fixed at `coord`
    const vz: Complex[] = [];
    for (let s = 0; s < samples; s++) vz.push({ x: coord, y: -extent + s * sampleStep });
    out.push({ z: vz, fz: vz.map(fn.f), axis: "re", isAxis: onAxis });

    // horizontal line: imaginary part fixed at `coord`
    const hz: Complex[] = [];
    for (let s = 0; s < samples; s++) hz.push({ x: -extent + s * sampleStep, y: coord });
    out.push({ z: hz, fz: hz.map(fn.f), axis: "im", isAxis: onAxis });
  }
  return out;
}
