import { useId } from "react";

/**
 * Solid metallic glass cube. Faces are brushed-steel ramps from the --metal-*
 * tokens; a faint sheen crosses the left face; bright edges on the front corner.
 */
const Logo = ({ size = 28 }) => {
  const id = useId().replace(/:/g, "");
  const stop = (v) => ({ stopColor: `var(${v})` });
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="logo" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}t`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" style={stop("--metal-hi")} />
          <stop offset="1" style={stop("--metal-mid")} />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" style={stop("--metal-mid")} />
          <stop offset="1" style={stop("--metal-lo")} />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="1" y1="0" x2="0.3" y2="1">
          <stop offset="0" style={stop("--metal-lo")} />
          <stop offset="1" style={stop("--metal-deep")} />
        </linearGradient>
      </defs>
      <path d="M16 3 27.5 9.5 16 16 4.5 9.5Z" fill={`url(#${id}t)`} />
      <path d="M4.5 9.5 16 16v13L4.5 22.5Z" fill={`url(#${id}l)`} />
      <path d="M16 16 27.5 9.5v13L16 29Z" fill={`url(#${id}r)`} />
      <path d="M4.5 13.2 9.4 16v4.3L4.5 17.5Z" className="logo-sheen" />
      <path d="M4.5 9.5 16 16l11.5-6.5M16 16v13" className="logo-edge" />
      <path d="M16 3 27.5 9.5v13L16 29 4.5 22.5v-13Z" className="logo-rim" />
    </svg>
  );
};

export default Logo;
