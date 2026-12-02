// Real load progress for the preloader: the 3D chunk arriving, the HDRI
// downloading, the first frame rendered. Plain pub/sub, no React state.

let progress = 0;
let finished = false;
const progressSubs = new Set();
const finishSubs = new Set();

export function reportProgress(p) {
  // Monotonic on purpose: sources report out of order, the bar never goes back.
  const next = Math.min(1, Math.max(progress, p));
  if (next === progress) return;
  progress = next;
  progressSubs.forEach((fn) => fn(progress));
}

export function onProgress(fn) {
  progressSubs.add(fn);
  fn(progress);
  return () => progressSubs.delete(fn);
}

/** Called once the preloader has left the screen. */
export function finishLoading() {
  if (finished) return;
  finished = true;
  finishSubs.forEach((fn) => fn());
  finishSubs.clear();
}

/** Runs fn after the preloader is gone (immediately if it already is). */
export function whenLoaded(fn) {
  if (finished) {
    fn();
    return () => {};
  }
  finishSubs.add(fn);
  return () => finishSubs.delete(fn);
}
