import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Logo from "./Logo";
import Scramble from "../motion/Scramble";
import { finishLoading, onProgress } from "../motion/loadState";
import { prefersReducedMotion } from "../motion/sceneState";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const MAX_WAIT = 9000; // never hold the page hostage to a slow HDRI

/** One rolling column of the counter, slot-machine style. */
const Digit = ({ value }) => (
  <span className="preloader-digit">
    <span className="preloader-strip" style={{ transform: `translateY(${-value * 10}%)` }}>
      {DIGITS.map((d) => (
        <span key={d}>{d}</span>
      ))}
    </span>
  </span>
);

/**
 * Full-screen loader: a rolling three-digit counter and a bar driven by real
 * load progress, then a curtain that lifts and hands over to the cube intro.
 */
const Preloader = ({ ready }) => {
  const root = useRef(null);
  const bar = useRef(null);
  const [shown, setShown] = useState(0);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const state = { v: 0 };
    let exiting = false;

    const exit = () => {
      if (exiting) return;
      exiting = true;
      if (reduced || !root.current) {
        setGone(true);
        finishLoading();
        return;
      }
      gsap
        .timeline({
          onComplete: () => {
            setGone(true);
          },
        })
        .to(".preloader-inner", { autoAlpha: 0, y: -24, duration: 0.5, ease: "power2.in" }, 0.15)
        // Hand over just before the curtain clears so the cube assembles in view.
        .add(finishLoading, 0.55)
        .to(root.current, { yPercent: -100, duration: 1.1, ease: "expo.inOut" }, 0.35);
    };

    const tween = (target) =>
      gsap.to(state, {
        v: target,
        duration: reduced ? 0 : 0.9,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => {
          const n = Math.round(state.v * 100);
          setShown(n);
          if (bar.current) bar.current.style.transform = `scaleX(${state.v})`;
        },
        onComplete: () => {
          if (target >= 1) exit();
        },
      });

    const off = onProgress((p) => tween(p));
    const timer = setTimeout(() => tween(1), MAX_WAIT);
    return () => {
      off();
      clearTimeout(timer);
      gsap.killTweensOf(state);
    };
  }, []);

  // Nothing 3D to wait for (no WebGL, or a wallet reconnected): finish now.
  useEffect(() => {
    if (ready === false) {
      setGone(true);
      finishLoading();
    }
  }, [ready]);

  if (gone) return null;

  const hundreds = Math.floor(shown / 100);
  const tens = Math.floor((shown % 100) / 10);
  const ones = shown % 10;

  return (
    <div ref={root} className="preloader" role="status" aria-live="polite">
      <span className="sr-only">Loading Blockbox, {shown} percent</span>
      <div className="preloader-inner" aria-hidden="true">
        <div className="preloader-mark">
          <Logo size={44} />
          <Scramble className="measured instrument" text="Assembling eight blocks" duration={1600} />
        </div>
        <div className="preloader-bar">
          <span ref={bar} />
        </div>
        <div className="preloader-count">
          <Digit value={hundreds} />
          <Digit value={tens} />
          <Digit value={ones} />
        </div>
      </div>
    </div>
  );
};

export default Preloader;
