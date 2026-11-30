import { describe, expect, it } from "vitest";
import { planeMorph } from "./plane-morph.js";
import { fnById } from "./functions.js";
import { cMul } from "../../primitives/complex.js";

const square = fnById("sq");

describe("planeMorph", () => {
  it("yields frames+1 steps from t=0 to t=1", () => {
    const steps = [...planeMorph({ fn: square, frames: 10 })];
    expect(steps).toHaveLength(11);
    expect(steps[0]!.description).toContain("t = 0.00");
    expect(steps[steps.length - 1]!.description).toContain("t = 1.00");
  });

  it("at t=0 the grid is undeformed (axis-aligned straight lines)", () => {
    const first = [...planeMorph({ fn: square, lines: 3, samples: 5, frames: 4 })][0]!;
    const verticals = first.scene.filter(
      (d) => d.kind === "polyline" && d.pts.every((p) => Math.abs(p.x - d.pts[0]!.x) < 1e-9),
    );
    // 3 grid coords -> 3 vertical lines all with constant real part
    expect(verticals.length).toBe(3);
  });

  it("at t=1 points equal f(z) exactly", () => {
    const steps = [...planeMorph({ fn: square, lines: 3, samples: 5, frames: 4 })];
    const last = steps[steps.length - 1]!;
    const line = last.scene.find((d) => d.kind === "polyline");
    expect(line && line.kind === "polyline").toBe(true);
    if (line && line.kind === "polyline") {
      // reconstruct the domain z for the first sample and check it maps to z^2.
      // first vertical line has real part -extent (default 2) => -2, imag -2.
      const z = { x: -2, y: -2 };
      const expected = cMul(z, z);
      expect(line.pts[0]!.x).toBeCloseTo(expected.x);
      expect(line.pts[0]!.y).toBeCloseTo(expected.y);
    }
  });

  it("holds points in place where f is undefined (1/z at origin)", () => {
    // the origin sample on an axis line: 1/z is undefined, so it should stay put
    const steps = [...planeMorph({ fn: fnById("inv"), lines: 3, samples: 3, frames: 2 })];
    const last = steps[steps.length - 1]!;
    const hasOrigin = last.scene.some(
      (d) => d.kind === "polyline" && d.pts.some((p) => Math.abs(p.x) < 1e-9 && Math.abs(p.y) < 1e-9),
    );
    expect(hasOrigin).toBe(true);
  });
});
