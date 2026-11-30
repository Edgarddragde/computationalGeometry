import { describe, expect, it } from "vitest";
import { cAbs, cDiv, cExp, cInv, cMul } from "./complex.js";

const close = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x).toBeCloseTo(b.x);
  expect(a.y).toBeCloseTo(b.y);
};

describe("complex arithmetic", () => {
  it("i * i = -1", () => {
    close(cMul({ x: 0, y: 1 }, { x: 0, y: 1 }), { x: -1, y: 0 });
  });

  it("(1+i)^2 = 2i", () => {
    close(cMul({ x: 1, y: 1 }, { x: 1, y: 1 }), { x: 0, y: 2 });
  });

  it("z * (1/z) = 1", () => {
    const z = { x: 3, y: -4 };
    close(cMul(z, cInv(z)), { x: 1, y: 0 });
  });

  it("|3+4i| = 5", () => {
    expect(cAbs({ x: 3, y: 4 })).toBe(5);
  });

  it("e^(i*pi) = -1 (Euler)", () => {
    close(cExp({ x: 0, y: Math.PI }), { x: -1, y: 0 });
  });

  it("division is multiplication by the inverse", () => {
    close(cDiv({ x: 1, y: 0 }, { x: 0, y: 1 }), { x: 0, y: -1 }); // 1/i = -i
  });
});
