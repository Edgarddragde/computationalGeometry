import { describe, expect, it } from "vitest";
import { convexHull } from "./monotone-chain.js";
import { cross, equals, type Vec2 } from "../../primitives/vec2.js";

const run = (pts: Vec2[]) => [...convexHull(pts)];

/** Pull the result polyline's vertices out of the final step. */
function finalHull(pts: Vec2[]): Vec2[] {
  const steps = run(pts);
  const last = steps[steps.length - 1]!;
  const poly = last.scene.find((d) => d.kind === "polyline" && d.id === "hull");
  return poly && poly.kind === "polyline" ? poly.pts : [];
}

/** A polygon is convex & CCW iff every consecutive triple turns left (> 0). */
function isConvexCCW(poly: Vec2[]): boolean {
  const n = poly.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % n]!;
    const c = poly[(i + 2) % n]!;
    if (cross(a, b, c) <= 0) return false;
  }
  return true;
}

describe("convexHull (monotone chain)", () => {
  it("returns the box corners for a square with an interior point", () => {
    const hull = finalHull([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 0, y: 4 },
      { x: 2, y: 2 }, // interior, must be excluded
    ]);
    expect(hull).toHaveLength(4);
    expect(isConvexCCW(hull)).toBe(true);
    expect(hull.some((p) => equals(p, { x: 2, y: 2 }))).toBe(false);
  });

  it("produces a convex CCW polygon for a random cloud", () => {
    const pts: Vec2[] = [];
    let seed = 12345;
    const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 60; i++) pts.push({ x: rand() * 100, y: rand() * 100 });
    const hull = finalHull(pts);
    expect(hull.length).toBeGreaterThanOrEqual(3);
    expect(isConvexCCW(hull)).toBe(true);
  });

  it("drops collinear interior points on an edge", () => {
    const hull = finalHull([
      { x: 0, y: 0 },
      { x: 1, y: 0 }, // on the bottom edge
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ]);
    expect(hull.some((p) => equals(p, { x: 1, y: 0 }))).toBe(false);
    expect(isConvexCCW(hull)).toBe(true);
  });

  it("handles fewer than 3 points without a hull polyline", () => {
    const steps = run([{ x: 0, y: 0 }, { x: 1, y: 1 }]);
    const last = steps[steps.length - 1]!;
    expect(last.description).toContain("< 3");
  });

  it("every step carries a non-empty scene and description", () => {
    const steps = run([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 0, y: 4 },
    ]);
    expect(steps.length).toBeGreaterThan(3);
    for (const s of steps) {
      expect(s.description.length).toBeGreaterThan(0);
      expect(s.scene.length).toBeGreaterThan(0);
    }
  });
});
