<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import type { Step, Vec2 } from "@cg/geometry-core";
import { Renderer2D } from "../render/renderer2d";

const props = defineProps<{
  step: Step | null;
  /** When false, clicks are inert (e.g. during algorithm playback). */
  editable: boolean;
  cursor?: "crosshair" | "pointer";
}>();

/** Emits the clicked point in world coordinates; the parent decides what it means. */
const emit = defineEmits<{ click: [p: Vec2] }>();

const canvas = ref<HTMLCanvasElement | null>(null);
let renderer: Renderer2D | null = null;

function redraw() {
  renderer?.render(props.step);
}

function onResize() {
  renderer?.resize();
  redraw();
}

function onClick(e: MouseEvent) {
  if (!props.editable || !renderer || !canvas.value) return;
  const rect = canvas.value.getBoundingClientRect();
  emit("click", renderer.canvasToWorld(e.clientX - rect.left, e.clientY - rect.top));
}

onMounted(() => {
  if (!canvas.value) return;
  renderer = new Renderer2D(canvas.value);
  redraw();
  window.addEventListener("resize", onResize);
});

onUnmounted(() => window.removeEventListener("resize", onResize));

watch(() => props.step, redraw);
</script>

<template>
  <canvas
    ref="canvas"
    class="viewport"
    :style="{ cursor: editable ? (cursor ?? 'crosshair') : 'default' }"
    @click="onClick"
  />
</template>

<style scoped>
.viewport {
  display: block;
  width: 100%;
  height: 100%;
  background: #12151c;
}
</style>
