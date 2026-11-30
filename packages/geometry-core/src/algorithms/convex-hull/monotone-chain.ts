import { cross, type Vec2 } from "../../primitives/vec2.js";
import type { Drawable, Step } from "../../step.js";

/**
 * Andrew's monotone chain convex hull.
 *
 * Sort points by (x, then y), then sweep to build the lower hull and the upper
 * hull into one shared stack. A vertex stays only while the last turn is
 * counter-clockwise; the orientation test `cross` decides every push and pop.
 *
 * Yields one Step per decision so the player can replay the reasoning.
 */
export function* convexHull(input: Vec2[]): Generator<Step> {
  const pts = dedupe(input).sort((a, b) => a.x - b.x || a.y - b.y);

  const inputScene = (): Drawable[] =>
    pts.map((p, i) => ({
      kind: "point" as const,
      id: `p${i}`,
      at: p,
      style: { role: "input" as const },
    }));

  if (pts.length < 3) {
    yield {
      description: `n = ${pts.length} < 3: hull is the points themselves`,
      scene: inputScene(),
    };
    return;
  }

  yield {
    description: `Sorted ${pts.length} points by (x, then y); sweeping left to right`,
    scene: inputScene(),
  };

  // Shared stack of point indices forming the hull under construction.
  const stack: number[] = [];

  function hullScene(activeIdx: number | null, extra: Drawable[] = []): Drawable[] {
    const scene: Drawable[] = inputScene();
    if (stack.length >= 2) {
      scene.push({
        kind: "polyline",
        id: "chain",
        pts: stack.map((i) => pts[i]!),
        style: { role: "accepted" },
      });
    }
    for (const i of stack) {
      scene.push({ kind: "point", id: `h${i}`, at: pts[i]!, style: { role: "accepted" } });
    }
    if (activeIdx !== null) {
      scene.push({ kind: "point", id: "active", at: pts[activeIdx]!, style: { role: "active" } });
    }
    return scene.concat(extra);
  }

  // One directed pass over `order`. `floor` is how many stack entries belong to
  // an already-finished pass and must never be popped.
  function* pass(order: number[], label: string, floor: number): Generator<Step> {
    for (const i of order) {
      yield {
        description: `${label}: consider point ${i} = (${fmt(pts[i]!)})`,
        scene: hullScene(i),
        highlight: ["active"],
      };

      while (stack.length - floor >= 2) {
        const o = stack[stack.length - 2]!;
        const b = stack[stack.length - 1]!;
        const d = cross(pts[o]!, pts[b]!, pts[i]!);
        const test: Drawable = {
          kind: "segment",
          id: "test",
          a: pts[o]!,
          b: pts[b]!,
          style: { role: "active" },
        };
        if (d > 0) {
          yield {
            description: `cross(${o},${b},${i}) = ${num(d)} > 0 → left turn (CCW) → keep ${b}`,
            scene: hullScene(i, [test]),
          };
          break;
        }
        const turn = d < 0 ? "right turn (CW)" : "collinear";
        yield {
          description: `cross(${o},${b},${i}) = ${num(d)} ≤ 0 → ${turn} → pop ${b}`,
          scene: hullScene(i, [
            { ...test, style: { role: "rejected" } },
            { kind: "point", id: "popped", at: pts[b]!, style: { role: "rejected" } },
          ]),
        };
        stack.pop();
      }

      stack.push(i);
      yield { description: `Push ${i} onto hull`, scene: hullScene(null) };
    }
  }

  // Lower hull: left to right over every point.
  yield* pass(pts.map((_, i) => i), "Lower hull", 0);

  // Upper hull: right to left, skipping the rightmost point (already placed).
  // The floor pins the lower hull: the last lower vertex is the upper pass base.
  const floor = stack.length;
  yield* pass(
    pts
      .map((_, i) => i)
      .reverse()
      .slice(1),
    "Upper hull",
    floor - 1,
  );

  // The last pushed point duplicates the starting point; drop it.
  stack.pop();

  const hullPts = stack.map((i) => pts[i]!);
  yield {
    description: `Hull closed with ${hullPts.length} vertices`,
    scene: [
      ...inputScene(),
      { kind: "polyline", id: "hull", pts: hullPts, closed: true, style: { role: "result" } },
      ...stack.map((i) => ({
        kind: "point" as const,
        id: `r${i}`,
        at: pts[i]!,
        style: { role: "result" as const },
      })),
    ],
  };
}

function dedupe(pts: Vec2[]): Vec2[] {
  const seen = new Set<string>();
  const out: Vec2[] = [];
  for (const p of pts) {
    const key = `${p.x},${p.y}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out;
}

const fmt = (p: Vec2): string => `${num(p.x)}, ${num(p.y)}`;
const num = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(2));
