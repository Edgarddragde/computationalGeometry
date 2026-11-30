import { describe, expect, it } from "vitest";
import {
  add,
  angle,
  components,
  cross2,
  dot,
  magnitude,
  sub,
  toDegrees,
} from "./vec2.js";

describe("vector algebra", () => {
  it("components is the displacement from tail to head", () => {
    expect(components({ x: 1, y: 1 }, { x: 4, y: 5 })).toEqual({ x: 3, y: 4 });
  });

  it("magnitude of (3,4) is 5", () => {
    expect(magnitude({ x: 3, y: 4 })).toBe(5);
  });

  it("angle of (1,1) is 45 degrees", () => {
    expect(toDegrees(angle({ x: 1, y: 1 }))).toBeCloseTo(45);
  });

  it("add and sub are inverses", () => {
    const a = { x: 2, y: -3 };
    const b = { x: -5, y: 1 };
    expect(sub(add(a, b), b)).toEqual(a);
  });

  it("dot of perpendicular vectors is 0", () => {
    expect(dot({ x: 1, y: 0 }, { x: 0, y: 1 })).toBe(0);
  });

  it("dot equals |a||b|cos(theta)", () => {
    const a = { x: 3, y: 0 };
    const b = { x: 0, y: 4 };
    expect(dot(a, b)).toBeCloseTo(magnitude(a) * magnitude(b) * Math.cos(Math.PI / 2));
  });

  it("cross2 is positive (out of screen) when b is CCW from a", () => {
    // +x cross +y = +1  (right-hand rule: out of the screen)
    expect(cross2({ x: 1, y: 0 }, { x: 0, y: 1 })).toBe(1);
  });

  it("cross2 is negative (into screen) when b is CW from a", () => {
    expect(cross2({ x: 0, y: 1 }, { x: 1, y: 0 })).toBe(-1);
  });

  it("cross2 is zero for parallel vectors", () => {
    expect(cross2({ x: 2, y: 4 }, { x: 1, y: 2 })).toBe(0);
  });

  it("|cross2| is the area of the spanned parallelogram", () => {
    // 3 wide, 2 tall axis-aligned box -> area 6
    expect(Math.abs(cross2({ x: 3, y: 0 }, { x: 0, y: 2 }))).toBe(6);
  });
});
