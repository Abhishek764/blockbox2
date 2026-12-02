// Plain mutable object shared by GSAP (writes, on scroll) and the three.js
// scene (reads, every frame). No React state, so scrolling never re-renders.
export const sceneState = {
  x: 1.85, // group position
  y: 0,
  scale: 1,
  turn: 0, // extra rotation (radians) layered on the idle spin
  explode: 0, // 0 = one cube, 1 = eight separated blocks
  share: 0, // 0..1, the amber block sliding out to another wallet
  ascii: 1, // 1 = drawn in glyphs (data), 0 = real glass (stored)
};

export const SCENE_REST = { ...sceneState };

export function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
