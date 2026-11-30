/** A point or vector in the plane. */
export interface Vec2 {
  x: number;
  y: number;
}

export const vec2 = (x: number, y: number): Vec2 => ({ x, y });

export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });

/**
 * Signed area of the parallelogram spanned by (b - o) and (c - o),
 * i.e. the 2x2 determinant | b-o  c-o |.
 *
 *   > 0 : o -> b -> c is a left turn  (counter-clockwise)
 *   < 0 : o -> b -> c is a right turn (clockwise)
 *   = 0 : the three points are collinear
 *
 * This single test is the backbone of most 2D computational geometry.
 */
export const cross = (o: Vec2, b: Vec2, c: Vec2): number =>
  (b.x - o.x) * (c.y - o.y) - (b.y - o.y) * (c.x - o.x);

export const equals = (a: Vec2, b: Vec2, eps = 1e-9): boolean =>
  Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps;

// --- Vector algebra -------------------------------------------------------
// A vector is the displacement between two points. These treat a Vec2 as that
// displacement (its components), independent of where it is anchored.

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });

export const scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });

/** Displacement from `tail` to `head`, i.e. the vector's components. */
export const components = (tail: Vec2, head: Vec2): Vec2 => sub(head, tail);

export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;

/**
 * 2D cross product of two vectors: the scalar a_x·b_y − a_y·b_x.
 *
 * This is the z-component of the 3D cross product (a,0) × (b,0), so it tells
 * you the direction along z by its sign:
 *   > 0 : points OUT of the screen (+z), a is CCW from b... (right-hand rule)
 *   < 0 : points INTO the screen (-z)
 *   = 0 : a and b are parallel (no perpendicular component)
 * Its magnitude equals the area of the parallelogram spanned by a and b.
 *
 * Distinct from `cross(o,b,c)` above, which is the orientation test on three
 * points; this one takes two displacement vectors.
 */
export const cross2 = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;

export const magnitude = (a: Vec2): number => Math.hypot(a.x, a.y);

/** Angle from the +x axis, in radians, in (-π, π]. */
export const angle = (a: Vec2): number => Math.atan2(a.y, a.x);

export const toDegrees = (rad: number): number => (rad * 180) / Math.PI;
