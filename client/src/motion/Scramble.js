import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./sceneState";

const HEX = "0123456789abcdef";

function scrambled(text, resolved) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // Keep structure (prefixes, separators, ellipses) readable while digits churn.
    if (i < resolved || !/[0-9a-zA-Z]/.test(ch) || (i < 2 && text.startsWith("0x"))) out += ch;
    else out += HEX[(Math.random() * 16) | 0];
  }
  return out;
}

/**
 * Hashes resolve from random hex, left to right, the first time they are seen
 * (or each time `play` turns true). Screen readers get the real value only.
 */
export default function Scramble({ text, play, duration = 900, className = "", as: Tag = "span", ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? text : scrambled(text, 0)));
  const [seen, setSeen] = useState(false);
  const active = play === undefined ? seen : play;

  useEffect(() => {
    if (play !== undefined || !ref.current) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [play]);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(text);
      return undefined;
    }
    if (!active) return undefined;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      if (now - last > 40 || t === 1) {
        last = now;
        setShown(t === 1 ? text : scrambled(text, Math.floor(t * t * text.length)));
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, text, duration]);

  return (
    <Tag ref={ref} className={className} {...rest}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </Tag>
  );
}
