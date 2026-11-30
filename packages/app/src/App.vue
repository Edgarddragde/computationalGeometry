<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  COMPLEX_FNS,
  convexHull,
  fnById,
  planeMorph,
  type Drawable,
  type Step,
  type Vec2,
} from "@cg/geometry-core";
import Viewport from "./components/Viewport.vue";
import { usePlayer } from "./player/usePlayer";
import { useVectors } from "./vectors/useVectors";
import { binaryOps } from "./vectors/operations";

type Mode = "algorithms" | "vectors" | "complex";
const mode = ref<Mode>("algorithms");

// --- Algorithms mode ------------------------------------------------------
const points = ref<Vec2[]>([]);
const steps = ref<Step[]>([]);
const player = usePlayer(steps);
const SPEEDS = [0.5, 1, 2, 4, 8, 16, 60];
const hasComputed = computed(() => steps.value.length > 0);

function addPoint(p: Vec2) {
  if (hasComputed.value) clearRun();
  points.value.push({ x: round(p.x), y: round(p.y) });
}
function compute() {
  if (points.value.length < 3) return;
  steps.value = [...convexHull(points.value)];
}
function clearRun() {
  player.pause();
  steps.value = [];
}
function clearPoints() {
  clearRun();
  points.value = [];
}
const round = (v: number) => Math.round(v * 2) / 2;

const idleStep = computed<Step | null>(() =>
  hasComputed.value
    ? null
    : {
        description: "",
        scene: points.value.map((p, i) => ({
          kind: "point" as const,
          id: `p${i}`,
          at: p,
          style: { role: "input" as const },
        })),
      },
);

// --- Vectors mode ---------------------------------------------------------
const vec = useVectors();
const showConstruction = ref(true);

/** The two selected vectors (in selection order), or null. */
const pair = computed(() => {
  if (vec.selected.value.length !== 2) return null;
  const find = (id: string) => vec.vectors.value.find((v) => v.id === id)!;
  const va = find(vec.selected.value[0]!);
  const vb = find(vec.selected.value[1]!);
  const a = components2(va.tailId, va.headId);
  const b = components2(vb.tailId, vb.headId);
  return { va, vb, a, b, ops: binaryOps(a, b) };
});

function components2(tailId: string, headId: string): Vec2 {
  const t = vec.pointOf(tailId);
  const h = vec.pointOf(headId);
  return { x: h.x - t.x, y: h.y - t.y };
}

const vectorStep = computed<Step>(() => {
  const scene: Drawable[] = [];
  // all points
  for (const p of vec.points.value) {
    const isTail = p.id === vec.pendingTailId.value;
    scene.push({
      kind: "point",
      id: p.id,
      at: p.at,
      style: { role: isTail ? "active" : "input" },
    });
  }
  // vectors as arrows
  for (const r of vec.readouts.value) {
    const v = vec.vectors.value.find((x) => x.id === r.id)!;
    scene.push({
      kind: "vector",
      id: v.id,
      tail: vec.pointOf(v.tailId),
      head: vec.pointOf(v.headId),
      label: `(${fmt(r.comp.x)}, ${fmt(r.comp.y)})`,
      style: { role: r.selected ? "selected" : "accepted" },
    });
  }
  // construction of operations when exactly two are selected
  const p = pair.value;
  if (p && showConstruction.value) {
    const origin = vec.pointOf(p.va.tailId); // anchor everything at a's tail
    const head = (v: Vec2) => ({ x: origin.x + v.x, y: origin.y + v.y });

    // a + b, drawn as the resultant from the common origin (role: result)
    scene.push({
      kind: "vector",
      id: "op-sum",
      tail: origin,
      head: head(p.ops.sum),
      label: `a+b (${fmt(p.ops.sum.x)}, ${fmt(p.ops.sum.y)})`,
      style: { role: "result" },
    });
    // the b-leg translated to a's head, showing the head-to-tail chain
    scene.push({
      kind: "vector",
      id: "op-sum-leg",
      tail: head(p.a),
      head: head(p.ops.sum),
      style: { role: "rejected" },
    });
    // a - b, the resultant from the common origin (role: active)
    scene.push({
      kind: "vector",
      id: "op-diff",
      tail: origin,
      head: head(p.ops.diff),
      label: `a-b (${fmt(p.ops.diff.x)}, ${fmt(p.ops.diff.y)})`,
      style: { role: "active" },
    });
    // the -b leg from a's head, showing a - b = a + (-b) head-to-tail
    scene.push({
      kind: "vector",
      id: "op-diff-leg",
      tail: head(p.a),
      head: head(p.ops.diff),
      label: `-b (${fmt(-p.b.x)}, ${fmt(-p.b.y)})`,
      style: { role: "rejected" },
    });
    // cross product direction glyph at the common origin
    if (p.ops.crossDir !== "none") {
      scene.push({
        kind: "glyph",
        id: "op-cross",
        at: origin,
        symbol: p.ops.crossDir,
        label: `a×b = ${fmt(p.ops.crossValue)}`,
        style: { role: "selected" },
      });
    }
  }
  return { description: "", scene };
});

// --- Complex mode ---------------------------------------------------------
const fnId = ref<string>("sq");
const hasMorph = computed(() => mode.value === "complex" && steps.value.length > 0);

function runMorph() {
  player.pause();
  steps.value = [...planeMorph({ fn: fnById(fnId.value), frames: 40 })];
}

// Recompute whenever the chosen function changes while in complex mode.
watch(fnId, () => {
  if (mode.value === "complex") runMorph();
});

// Entering/leaving complex mode swaps what the shared player is driving.
watch(mode, (m) => {
  player.pause();
  steps.value = [];
  if (m === "complex") runMorph();
});

function onViewportClick(p: Vec2) {
  if (mode.value === "algorithms") addPoint(p);
  else if (mode.value === "vectors") vec.onClick(p);
  // complex mode: clicks are inert (the plane is generated, not placed)
}

const shownStep = computed(() => {
  if (mode.value === "vectors") return vectorStep.value;
  if (mode.value === "complex") return player.current.value;
  return hasComputed.value ? player.current.value : idleStep.value;
});

// Clicks edit only in algorithms (while idle) and vectors modes.
const editable = computed(() => {
  if (mode.value === "complex") return false;
  if (mode.value === "vectors") return true;
  return !hasComputed.value;
});
const cursor = computed<"crosshair" | "pointer">(() =>
  mode.value === "vectors" && vec.pendingTailId.value === null ? "pointer" : "crosshair",
);

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2));
</script>

<template>
  <div class="layout">
    <aside class="panel">
      <h1>Computational Geometry</h1>

      <div class="modes">
        <button :class="{ on: mode === 'algorithms' }" @click="mode = 'algorithms'">
          Algorithms
        </button>
        <button :class="{ on: mode === 'vectors' }" @click="mode = 'vectors'">
          Vectors
        </button>
        <button :class="{ on: mode === 'complex' }" @click="mode = 'complex'">
          Complex
        </button>
      </div>

      <!-- ALGORITHMS -->
      <template v-if="mode === 'algorithms'">
        <p class="sub">Convex hull · monotone chain</p>
        <div class="group">
          <button @click="compute" :disabled="points.length < 3">Compute hull</button>
          <button @click="clearPoints" class="ghost">Clear</button>
        </div>
        <p class="hint">Click to drop points ({{ points.length }}). Need 3+.</p>

        <template v-if="hasComputed">
          <div class="group">
            <button @click="player.stepBack" title="Previous">◀</button>
            <button @click="player.toggle">{{ player.playing.value ? "Pause" : "Play" }}</button>
            <button @click="player.stepForward" title="Next">▶</button>
          </div>
          <label class="speed">
            Speed
            <select v-model.number="player.speed.value">
              <option v-for="s in SPEEDS" :key="s" :value="s">{{ s }}×/s</option>
            </select>
          </label>
          <input
            class="scrub"
            type="range"
            min="0"
            :max="player.count.value - 1"
            :value="player.index.value"
            @input="player.seek(($event.target as HTMLInputElement).valueAsNumber)"
          />
          <p class="counter">Step {{ player.index.value + 1 }} / {{ player.count.value }}</p>
          <div class="reasoning">{{ player.current.value?.description }}</div>
        </template>
      </template>

      <!-- VECTORS -->
      <template v-else-if="mode === 'vectors'">
        <p class="sub">Build and select vectors</p>
        <p class="hint">
          <template v-if="vec.pendingTailId.value === null">
            Click an empty spot or point to set the <b>tail</b>, or click an arrow to select it.
          </template>
          <template v-else>
            Now click to set the <b>head</b> (snaps to a nearby point).
          </template>
        </p>
        <div class="group">
          <button
            class="ghost"
            @click="vec.cancelPending"
            :disabled="vec.pendingTailId.value === null"
          >
            Cancel
          </button>
          <button class="ghost" @click="vec.clear">Clear</button>
        </div>

        <p class="counter">
          {{ vec.vectors.value.length }} vectors · {{ vec.selected.value.length }} selected
        </p>

        <ul class="veclist">
          <li
            v-for="r in vec.readouts.value"
            :key="r.id"
            :class="{ sel: r.selected }"
            @click="vec.toggleSelect(r.id)"
          >
            <div class="vname">{{ r.id }}</div>
            <div class="vrow">components ({{ fmt(r.comp.x) }}, {{ fmt(r.comp.y) }})</div>
            <div class="vrow">|v| = {{ r.mag.toFixed(3) }}</div>
            <div class="vrow">θ = {{ r.deg.toFixed(1) }}°</div>
          </li>
        </ul>

        <div v-if="pair" class="ops">
          <div class="ops-head">
            <span>a = {{ pair.va.id }}, b = {{ pair.vb.id }}</span>
            <label class="toggle">
              <input type="checkbox" v-model="showConstruction" />
              draw
            </label>
          </div>
          <div class="op op-sum">a + b = ({{ fmt(pair.ops.sum.x) }}, {{ fmt(pair.ops.sum.y) }})</div>
          <div class="op op-diff">a − b = ({{ fmt(pair.ops.diff.x) }}, {{ fmt(pair.ops.diff.y) }})</div>
          <div class="op">a · b = {{ fmt(pair.ops.dotValue) }}</div>
          <div class="op op-cross">
            a × b = {{ fmt(pair.ops.crossValue) }}
            <template v-if="pair.ops.crossDir === 'out'"> ⊙ out of screen (+z)</template>
            <template v-else-if="pair.ops.crossDir === 'into'"> ⊗ into screen (−z)</template>
            <template v-else> — parallel, no z-component</template>
          </div>
        </div>
        <p class="hint" v-else-if="vec.selected.value.length < 2">
          Select two vectors (click their arrows) to compute a+b, a−b, a·b, a×b.
        </p>
        <p class="hint" v-else>
          More than two selected — deselect down to two.
        </p>
      </template>

      <!-- COMPLEX -->
      <template v-else>
        <p class="sub">Watch the plane bend under f(z)</p>
        <label class="speed">
          f(z)
          <select v-model="fnId">
            <option v-for="fn in COMPLEX_FNS" :key="fn.id" :value="fn.id">{{ fn.label }}</option>
          </select>
        </label>
        <p class="hint">
          Each point z moves along (1−t)·z + t·f(z). The axes are highlighted so
          you can see where the real and imaginary lines land.
        </p>

        <template v-if="hasMorph">
          <div class="group">
            <button @click="player.stepBack" title="Previous">◀</button>
            <button @click="player.toggle">{{ player.playing.value ? "Pause" : "Play" }}</button>
            <button @click="player.stepForward" title="Next">▶</button>
          </div>
          <label class="speed">
            Speed
            <select v-model.number="player.speed.value">
              <option v-for="s in SPEEDS" :key="s" :value="s">{{ s }}×/s</option>
            </select>
          </label>
          <input
            class="scrub"
            type="range"
            min="0"
            :max="player.count.value - 1"
            :value="player.index.value"
            @input="player.seek(($event.target as HTMLInputElement).valueAsNumber)"
          />
          <p class="counter">Frame {{ player.index.value + 1 }} / {{ player.count.value }}</p>
          <div class="reasoning">{{ player.current.value?.description }}</div>
        </template>
      </template>
    </aside>

    <main class="stage">
      <Viewport
        :step="shownStep"
        :editable="editable"
        :cursor="cursor"
        @click="onViewportClick"
      />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  height: 100vh;
}
.panel {
  padding: 20px;
  background: #1a1e27;
  color: #e6e9ef;
  overflow-y: auto;
  border-right: 1px solid #2a2f3a;
}
h1 {
  font-size: 18px;
  margin: 0 0 14px;
}
.modes {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
}
.modes button {
  flex: 1;
  background: #2a2f3a;
  color: #c3c9d6;
}
.modes button.on {
  background: #3b82f6;
  color: #fff;
}
.sub {
  margin: 0 0 16px;
  color: #8891a7;
  font-size: 13px;
}
.group {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
button {
  flex: 1;
  padding: 8px 10px;
  background: #3b82f6;
  color: #fff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
button.ghost {
  background: #2a2f3a;
}
.hint {
  color: #8891a7;
  font-size: 12px;
  margin: 4px 0 16px;
}
.speed {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  margin-bottom: 12px;
}
select {
  background: #2a2f3a;
  color: #e6e9ef;
  border: 1px solid #3a4152;
  border-radius: 4px;
  padding: 4px;
}
.scrub {
  width: 100%;
}
.counter {
  font-size: 12px;
  color: #8891a7;
  margin: 4px 0 12px;
}
.reasoning {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  line-height: 1.5;
  background: #12151c;
  border: 1px solid #2a2f3a;
  border-radius: 6px;
  padding: 10px 12px;
  color: #ffb020;
  white-space: pre-wrap;
}
.veclist {
  list-style: none;
  padding: 0;
  margin: 0 0 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.veclist li {
  background: #12151c;
  border: 1px solid #2a2f3a;
  border-radius: 6px;
  padding: 8px 10px;
  cursor: pointer;
  font-family: ui-monospace, monospace;
  font-size: 12px;
}
.veclist li.sel {
  border-color: #a855f7;
  box-shadow: 0 0 0 1px #a855f7 inset;
}
.vname {
  color: #e6e9ef;
  margin-bottom: 4px;
}
.vrow {
  color: #8891a7;
}
.ops {
  background: #12151c;
  border: 1px solid #2a2f3a;
  border-radius: 6px;
  padding: 10px 12px;
  font-family: ui-monospace, monospace;
  font-size: 13px;
}
.ops-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #8891a7;
  font-size: 12px;
  margin-bottom: 8px;
}
.toggle {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.op {
  color: #e6e9ef;
  padding: 3px 0;
}
.op-sum {
  color: #22c55e;
}
.op-diff {
  color: #ffb020;
}
.op-cross {
  color: #a855f7;
}
.stage {
  position: relative;
}
</style>
