import { computed, ref, watch, type Ref } from "vue";
import type { Step } from "@cg/geometry-core";

/**
 * Drives a sequence of steps. The tick interval IS the speed control: one step
 * is consumed per interval. Works for any algorithm's Step[].
 */
export function usePlayer(steps: Ref<Step[]>) {
  const index = ref(0);
  const playing = ref(false);
  /** Steps per second. 0.5 = slow study, 60 = near machine speed. */
  const speed = ref(4);

  let timer: number | null = null;

  const current = computed<Step | null>(() => steps.value[index.value] ?? null);
  const count = computed(() => steps.value.length);
  const atEnd = computed(() => index.value >= count.value - 1);

  function stopTimer() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function tick() {
    if (atEnd.value) {
      pause();
      return;
    }
    index.value++;
  }

  function play() {
    if (count.value === 0) return;
    if (atEnd.value) index.value = 0; // replay from start
    playing.value = true;
    stopTimer();
    timer = window.setInterval(tick, 1000 / speed.value);
  }

  function pause() {
    playing.value = false;
    stopTimer();
  }

  function toggle() {
    playing.value ? pause() : play();
  }

  function stepForward() {
    pause();
    if (!atEnd.value) index.value++;
  }

  function stepBack() {
    pause();
    if (index.value > 0) index.value--;
  }

  function seek(i: number) {
    index.value = Math.max(0, Math.min(count.value - 1, i));
  }

  function reset() {
    pause();
    index.value = 0;
  }

  // Re-arm the timer when speed changes mid-play.
  watch(speed, () => {
    if (playing.value) play();
  });

  // Reset to the first step whenever a new computation loads.
  watch(steps, () => reset());

  return {
    index,
    playing,
    speed,
    current,
    count,
    atEnd,
    play,
    pause,
    toggle,
    stepForward,
    stepBack,
    seek,
    reset,
  };
}
