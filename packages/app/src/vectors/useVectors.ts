import { computed, ref } from "vue";
import {
  angle,
  components,
  magnitude,
  toDegrees,
  type Vec2,
} from "@cg/geometry-core";

export interface PlacedPoint {
  id: string;
  at: Vec2;
}

export interface VectorRef {
  id: string;
  tailId: string;
  headId: string;
}

/** Click within this many world units of a point to snap to it. */
const SNAP_RADIUS = 0.6;

/**
 * Vector construction state. Points are shared and referenced by id, so a
 * vector's endpoints can be existing points (snapped) or freshly created ones.
 * Selection is kept as an ordered list, which is what future binary operations
 * (add, subtract, dot) will consume.
 */
export function useVectors() {
  const points = ref<PlacedPoint[]>([]);
  const vectors = ref<VectorRef[]>([]);
  const pendingTailId = ref<string | null>(null);
  const selected = ref<string[]>([]);

  let nextId = 0;
  const makeId = (prefix: string) => `${prefix}${nextId++}`;

  const pointOf = (id: string): Vec2 =>
    points.value.find((p) => p.id === id)!.at;

  function nearestPoint(at: Vec2): PlacedPoint | null {
    let best: PlacedPoint | null = null;
    let bestD = SNAP_RADIUS;
    for (const p of points.value) {
      const d = Math.hypot(p.at.x - at.x, p.at.y - at.y);
      if (d <= bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  /** Snap to an existing point if close, otherwise create one here. */
  function resolvePoint(at: Vec2): string {
    const hit = nearestPoint(at);
    if (hit) return hit.id;
    const p: PlacedPoint = { id: makeId("pt"), at: snap(at) };
    points.value.push(p);
    return p.id;
  }

  /** Distance from a point to a vector's segment, in world units. */
  function distanceToVector(v: VectorRef, at: Vec2): number {
    const a = pointOf(v.tailId);
    const b = pointOf(v.headId);
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby;
    if (len2 === 0) return Math.hypot(at.x - a.x, at.y - a.y);
    let t = ((at.x - a.x) * abx + (at.y - a.y) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(at.x - (a.x + t * abx), at.y - (a.y + t * aby));
  }

  function nearestVector(at: Vec2): VectorRef | null {
    let best: VectorRef | null = null;
    let bestD = SNAP_RADIUS;
    for (const v of vectors.value) {
      const d = distanceToVector(v, at);
      if (d <= bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  /**
   * A click while building vectors. If it lands on an existing vector, toggle
   * its selection. Otherwise it's the tail (first click) or head (second) of a
   * new vector.
   */
  function onClick(at: Vec2): void {
    if (pendingTailId.value === null) {
      const hitVec = nearestVector(at);
      if (hitVec) {
        toggleSelect(hitVec.id);
        return;
      }
      pendingTailId.value = resolvePoint(at);
      return;
    }
    const headId = resolvePoint(at);
    if (headId !== pendingTailId.value) {
      vectors.value.push({
        id: makeId("v"),
        tailId: pendingTailId.value,
        headId,
      });
    }
    pendingTailId.value = null;
  }

  function toggleSelect(id: string): void {
    const i = selected.value.indexOf(id);
    if (i >= 0) selected.value.splice(i, 1);
    else selected.value.push(id);
  }

  function cancelPending(): void {
    pendingTailId.value = null;
  }

  function clear(): void {
    points.value = [];
    vectors.value = [];
    selected.value = [];
    pendingTailId.value = null;
  }

  /** Derived readouts: components, magnitude, angle per vector. */
  const readouts = computed(() =>
    vectors.value.map((v) => {
      const comp = components(pointOf(v.tailId), pointOf(v.headId));
      return {
        id: v.id,
        comp,
        mag: magnitude(comp),
        deg: toDegrees(angle(comp)),
        selected: selected.value.includes(v.id),
      };
    }),
  );

  return {
    points,
    vectors,
    pendingTailId,
    selected,
    readouts,
    pointOf,
    onClick,
    toggleSelect,
    cancelPending,
    clear,
  };
}

const snap = (p: Vec2): Vec2 => ({
  x: Math.round(p.x * 2) / 2,
  y: Math.round(p.y * 2) / 2,
});
