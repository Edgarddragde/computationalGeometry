import { add, cross2, dot, sub, type Vec2 } from "@cg/geometry-core";

export interface BinaryOps {
  sum: Vec2; // a + b
  diff: Vec2; // a - b
  dotValue: number; // a · b
  crossValue: number; // a × b (scalar, z-component)
  crossDir: "out" | "into" | "none"; // sign of the cross product
}

/** All four operations on two vectors given by their components. */
export function binaryOps(a: Vec2, b: Vec2): BinaryOps {
  const crossValue = cross2(a, b);
  return {
    sum: add(a, b),
    diff: sub(a, b),
    dotValue: dot(a, b),
    crossValue,
    crossDir: crossValue > 1e-12 ? "out" : crossValue < -1e-12 ? "into" : "none",
  };
}
