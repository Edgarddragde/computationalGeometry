import type { Vec2 } from "./primitives/vec2.js";

/**
 * Visual style hints. Renderers map these to concrete colors/widths;
 * the core never names a pixel color.
 */
export type Role =
  | "input"     // raw data, not yet processed
  | "active"    // the element currently under consideration
  | "accepted"  // committed to the result
  | "rejected"  // tested and discarded
  | "result"    // final answer
  | "selected"; // picked by the user (e.g. a chosen vector)

export interface Style {
  role?: Role;
}

/** Anything a renderer can draw. New geometry branches add new kinds here. */
export type Drawable =
  | { kind: "point"; id: string; at: Vec2; style?: Style }
  | { kind: "segment"; id: string; a: Vec2; b: Vec2; style?: Style }
  | { kind: "polyline"; id: string; pts: Vec2[]; closed?: boolean; style?: Style }
  /** A directed arrow from `tail` to `head`, drawn with an arrowhead. */
  | { kind: "vector"; id: string; tail: Vec2; head: Vec2; label?: string; style?: Style }
  /**
   * A small symbol at a point. `out` is the ⊙ (vector out of the screen),
   * `into` is the ⊗ (into the screen) — the z-direction of a 2D cross product.
   */
  | { kind: "glyph"; id: string; at: Vec2; symbol: "out" | "into"; label?: string; style?: Style };

/**
 * One frame of a computation. `description` states the reasoning behind this
 * step in terms of the logic itself (e.g. the sign of a determinant), not a
 * narrated summary.
 */
export interface Step {
  description: string;
  scene: Drawable[];
  highlight?: string[];
}

/** An algorithm is a function that turns input into a sequence of steps. */
export type Algorithm<Input> = (input: Input) => Generator<Step>;
