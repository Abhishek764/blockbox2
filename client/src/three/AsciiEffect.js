import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import * as THREE from "three";

// Dark to bright. Each cell of the screen becomes one of these glyphs.
const CHARS = " .:-=+*o#%@";

function makeAtlas(chars) {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size * chars.length;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#fff";
  ctx.font = `600 ${size * 0.86}px "Atkinson Hyperlegible Mono", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  [...chars].forEach((ch, i) => ctx.fillText(ch, i * size + size / 2, size / 2 + size * 0.04));
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

const FRAG = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uCell;
  uniform float uCount;
  uniform float uMix;

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 px = uv * resolution;
    vec2 cell = floor(px / uCell);
    vec2 cellUv = (cell + 0.5) * uCell / resolution;
    vec3 c = texture2D(inputBuffer, cellUv).rgb;

    // Perceptual brightness picks the glyph; the scene colour tints it.
    float l = pow(clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0), 1.0 / 2.2);
    // Dark cells stay empty: the glyphs belong to the object, not the page.
    float idx = l < 0.17 ? 0.0 : floor(clamp((l - 0.17) * 1.6 + 1.0 / uCount, 0.0, 0.999) * uCount);
    vec2 inCell = fract(px / uCell);
    float glyph = texture2D(uAtlas, vec2((idx + inCell.x) / uCount, inCell.y)).r;

    float peak = max(max(c.r, c.g), c.b);
    vec3 hue = c / max(peak, 0.04);
    float sat = clamp((peak - min(min(c.r, c.g), c.b)) / max(peak, 0.04), 0.0, 1.0);
    vec3 ink = mix(vec3(0.78, 0.8, 0.84), hue, smoothstep(0.08, 0.45, sat));
    vec3 ascii = ink * glyph * (0.2 + l * (1.0 + sat * 0.6));

    outputColor = vec4(mix(inputColor.rgb, ascii, uMix), inputColor.a);
  }
`;

/** Renders the frame as coloured glyphs; uMix blends back to the real image. */
export class AsciiEffect extends Effect {
  constructor({ cell = 9 } = {}) {
    super("AsciiEffect", FRAG, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([
        ["uAtlas", new THREE.Uniform(makeAtlas(CHARS))],
        ["uCell", new THREE.Uniform(cell)],
        ["uCount", new THREE.Uniform(CHARS.length)],
        ["uMix", new THREE.Uniform(1)],
      ]),
    });
  }

  set mix(v) {
    this.uniforms.get("uMix").value = v;
  }

  set cell(v) {
    this.uniforms.get("uCell").value = v;
  }
}
