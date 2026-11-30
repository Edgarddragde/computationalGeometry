import { cAdd, cExp, cInv, cMul, type Complex } from "../../primitives/complex.js";

export interface ComplexFn {
  id: string;
  label: string; // human-readable, e.g. "z²"
  /** Returns f(z), or null where f is undefined (e.g. 1/z at the origin). */
  f: (z: Complex) => Complex | null;
}

const square = (z: Complex) => cMul(z, z);
const cube = (z: Complex) => cMul(cMul(z, z), z);

export const COMPLEX_FNS: ComplexFn[] = [
  { id: "sq", label: "z²", f: (z) => square(z) },
  { id: "cube", label: "z³", f: (z) => cube(z) },
  {
    id: "inv",
    label: "1 / z",
    f: (z) => (z.x === 0 && z.y === 0 ? null : cInv(z)),
  },
  {
    id: "sq-plus-c",
    label: "z² + (−0.5 + 0.2i)",
    f: (z) => cAdd(square(z), { x: -0.5, y: 0.2 }),
  },
  { id: "exp", label: "eᶻ", f: (z) => cExp(z) },
];

export const fnById = (id: string): ComplexFn =>
  COMPLEX_FNS.find((fn) => fn.id === id) ?? COMPLEX_FNS[0]!;
