import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { prefersReducedMotion, sceneState } from "../motion/sceneState";
import { reportProgress } from "../motion/loadState";
import { AsciiEffect } from "./AsciiEffect";

// The 3D chunk has arrived; the HDRI download fills the next stretch.
reportProgress(0.3);
THREE.DefaultLoadingManager.onProgress = (_url, loaded, total) => {
  if (total > 0) reportProgress(0.3 + 0.55 * (loaded / total));
};

/** Mounted once everything inside Suspense is ready: wait two frames, done. */
function Ready() {
  useEffect(() => {
    let a = 0;
    let b = 0;
    a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => reportProgress(1));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, []);
  return null;
}

// Studio HDRI from Poly Haven (CC0), served locally. See public/hdri/CREDITS.md.
const HDRI_URL = `${process.env.PUBLIC_URL}/hdri/studio_small_09_1k.hdr`;

// three.js needs concrete colours; these mirror the Console tokens.
const GLASS = "#eef2f6";
const STEEL = "#b4bcc6";

// One coloured glass block per stored image, around the spectrum. The last
// one (front, top, right) is the shared block and stays amber: a person.
const CORE_HUES = ["#38e1f0", "#ff5c7a", "#8b7cff", "#7cf06a", "#4c8dff", "#ff5fd2", "#3ff2c0", "#ffb547"];

const BLOCK = 1; // each of the 8 blocks
const GAP = 0.035;
const BAR = 0.055; // steel edge thickness

/* ------------------------------------------------------------------ */
/* Background: slow graphite flow, like light moving through smoked glass */

const FLOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLOW_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 p = vUv * vec2(3.4, 1.9);
    float t = uTime * 0.035;
    vec2 warp = vec2(fbm(p * 1.2 + t), fbm(p * 1.2 - t + 4.0));
    float n = fbm(p + warp * 0.9 + vec2(t, -t * 0.5) + vec2(0.0, uScroll * 0.8));

    vec3 base = vec3(0.045, 0.051, 0.062);
    vec3 lift = vec3(0.115, 0.128, 0.148);
    vec3 col = mix(base, lift, smoothstep(0.38, 0.9, n) * 0.6);

    // Two faint light sources: cool (an instrument) high right, amber (a person) low left.
    col += vec3(0.018, 0.032, 0.055) * smoothstep(1.1, 0.0, length(vUv - vec2(0.82, 0.78)));
    col += vec3(0.045, 0.03, 0.0) * smoothstep(0.9, 0.0, length(vUv - vec2(0.12, 0.12))) * 0.7;

    // Prismatic haze behind the cube: the coloured glass lighting the fog.
    vec2 d = (vUv - vec2(0.578, 0.5)) * vec2(48.0, 27.0); // plane units
    float r = length(d);
    float a = atan(d.y, d.x) + uTime * 0.06 + n * 1.5;
    vec3 prism = 0.5 + 0.5 * cos(a + vec3(0.0, 2.1, 4.2));
    col += prism * 0.075 * smoothstep(6.5, 0.5, r) * (0.55 + n);

    // Vignette keeps the edges under the UI quiet.
    col *= mix(0.72, 1.0, smoothstep(1.05, 0.25, length((vUv - 0.5) * vec2(1.4, 1.0))));
    // Values above are authored in sRGB; the composer expects linear.
    gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
  }
`;

function Flow({ still }) {
  const uniforms = useMemo(() => ({ uTime: { value: 12 }, uScroll: { value: 0 } }), []);
  useFrame((_, dt) => {
    if (!still) uniforms.uTime.value += dt;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const target = max > 0 ? window.scrollY / max : 0;
    uniforms.uScroll.value += (target - uniforms.uScroll.value) * 0.06;
  });
  return (
    <mesh position={[0, 0, -7]} renderOrder={-1}>
      <planeGeometry args={[48, 27]} />
      <shaderMaterial uniforms={uniforms} vertexShader={FLOW_VERT} fragmentShader={FLOW_FRAG} depthWrite={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* The cube: eight smoked-glass blocks, each in a polished steel frame */

const OFFSETS = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) OFFSETS.push([x, y, z]);
// The block that slides out on "share": front, top, right.
const SHARED = OFFSETS.findIndex(([x, y, z]) => x === 1 && y === 1 && z === 1);

// Soft radial falloff for the halo around each core.
function makeHaloTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.55)");
  g.addColorStop(0.45, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function useBlockAssets() {
  return useMemo(() => {
    const haloTex = makeHaloTexture();
    const len = BLOCK + BAR;
    const bars = [];
    const h = BLOCK / 2;
    for (const a of [-h, h]) {
      for (const b of [-h, h]) {
        bars.push({ axis: 0, pos: [0, a, b] });
        bars.push({ axis: 1, pos: [a, 0, b] });
        bars.push({ axis: 2, pos: [a, b, 0] });
      }
    }
    const glassProps = {
      transmission: 1,
      thickness: 1.5,
      roughness: 0.1,
      ior: 1.5,
      specularIntensity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.6,
      color: new THREE.Color(GLASS),
      attenuationDistance: 1.7,
    };
    return {
      bars,
      barGeoms: [
        new THREE.BoxGeometry(len, BAR, BAR),
        new THREE.BoxGeometry(BAR, len, BAR),
        new THREE.BoxGeometry(BAR, BAR, len),
      ],
      core: new THREE.BoxGeometry(BLOCK - BAR * 0.6, BLOCK - BAR * 0.6, BLOCK - BAR * 0.6),
      heart: new THREE.IcosahedronGeometry(0.15, 3),
      hearts: CORE_HUES.map(
        (hex) =>
          new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 2.2,
            roughness: 0.4,
            toneMapped: false,
          })
      ),
      // Light that escapes the glass: additive, drawn after it, never occluded.
      halos: CORE_HUES.map(
        (hex) =>
          new THREE.SpriteMaterial({
            map: haloTex,
            color: hex,
            blending: THREE.AdditiveBlending,
            depthTest: false,
            depthWrite: false,
            transparent: true,
            toneMapped: false,
          })
      ),
      // Coloured glass with a thin-film rainbow and a little dispersion.
      glasses: CORE_HUES.map(
        (hex) =>
          new THREE.MeshPhysicalMaterial({
            ...glassProps,
            color: new THREE.Color(GLASS).lerp(new THREE.Color(hex), 0.5),
            attenuationColor: new THREE.Color(hex),
            attenuationDistance: 1.1,
            iridescence: 1,
            iridescenceIOR: 1.45,
            iridescenceThicknessRange: [180, 720],
            dispersion: 4,
          })
      ),
      steel: new THREE.MeshStandardMaterial({ color: STEEL, metalness: 1, roughness: 0.2, envMapIntensity: 1.4 }),
    };
  }, []);
}

const V_LOCAL = new THREE.Vector3();
const V_TARGET = new THREE.Vector3();
const Q_SPIN = new THREE.Quaternion();
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function BlockCube({ still }) {
  const group = useRef();
  const blocks = useRef([]);
  const shared = useRef();
  const hearts = useRef([]);
  const clock = useRef(0);
  const assets = useBlockAssets();
  const spin = useRef(0);
  const width = useThree((s) => s.size.width);
  const narrow = width < 900;

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = sceneState;
    const k = 1 - Math.exp(-dt * 6); // frame-rate independent smoothing

    if (!still) spin.current += dt * 0.14;

    const tx = narrow ? 0 : s.x;
    const ty = narrow ? s.y + 1.35 : s.y;
    const ts = narrow ? s.scale * 0.62 : s.scale;
    g.position.x += (tx - g.position.x) * k;
    g.position.y += (ty - g.position.y) * k;
    const sc = g.scale.x + (ts - g.scale.x) * k;
    g.scale.setScalar(sc);
    g.rotation.y += (spin.current + s.turn + 0.62 - g.rotation.y) * k;
    g.rotation.x += (0.42 + s.explode * 0.12 - g.rotation.x) * k;

    // Spread the blocks apart along their own diagonal, with a little twist.
    const spread = (BLOCK + GAP) / 2 + s.explode * 0.4;
    blocks.current.forEach((b, i) => {
      if (!b) return;
      const [ox, oy, oz] = OFFSETS[i];
      b.position.set(ox * spread, oy * spread, oz * spread);
      const twist = s.explode * 0.3 * (i % 2 ? 1 : -1);
      b.rotation.set(twist * oy, twist * ox, twist * oz);
    });

    // The shared block lives outside the spinning group so it can leave in
    // world space: always out to the right, towards "another wallet".
    const sb = shared.current;
    if (sb) {
      g.updateMatrixWorld();
      const [ox, oy, oz] = OFFSETS[SHARED];
      V_LOCAL.set(ox * spread, oy * spread, oz * spread).applyMatrix4(g.matrixWorld);
      V_TARGET.set(g.position.x + 1.45 * sc, g.position.y + 0.75 * sc, g.position.z + 1.1);
      sb.position.copy(V_LOCAL).lerp(V_TARGET, s.share);
      sb.quaternion.copy(g.quaternion).multiply(Q_SPIN.setFromAxisAngle(Y_AXIS, s.share * Math.PI * 0.75));
      sb.scale.setScalar(sc);
    }

    // Cores breathe slowly and brighten when the blocks separate.
    clock.current += still ? 0 : dt;
    assets.hearts.forEach((m, i) => {
      const breath = Math.sin(clock.current * 1.3 + i * 0.8);
      const lift = i === SHARED ? s.share * 2.5 : 0; // the shared block flares as it leaves
      m.emissiveIntensity = 3 + s.explode * 2 + lift + 0.8 * breath;
      assets.halos[i].opacity = Math.min(1, 0.55 + s.explode * 0.35 + lift * 0.2 + 0.15 * breath);
    });
    hearts.current.forEach((h) => {
      if (h) h.rotation.y += still ? 0 : dt * 0.6;
    });
  });

  return (
    <>
      <group ref={group} rotation={[0.42, 0.62, 0]}>
        {OFFSETS.map((_, i) =>
          i === SHARED ? null : (
            <group key={i} ref={(el) => (blocks.current[i] = el)}>
              <mesh geometry={assets.heart} material={assets.hearts[i]} ref={(el) => (hearts.current[i] = el)} />
              <sprite material={assets.halos[i]} scale={0.95} renderOrder={10} />
              <mesh geometry={assets.core} material={assets.glasses[i]} />
              {assets.bars.map((bar, j) => (
                <mesh key={j} geometry={assets.barGeoms[bar.axis]} material={assets.steel} position={bar.pos} />
              ))}
            </group>
          )
        )}
      </group>
      <group ref={shared}>
        <mesh geometry={assets.heart} material={assets.hearts[SHARED]} ref={(el) => (hearts.current[SHARED] = el)} />
        <sprite material={assets.halos[SHARED]} scale={0.95} renderOrder={10} />
        <mesh geometry={assets.core} material={assets.glasses[SHARED]} />
        {assets.bars.map((bar, j) => (
          <mesh key={j} geometry={assets.barGeoms[bar.axis]} material={assets.steel} position={bar.pos} />
        ))}
      </group>
    </>
  );
}

/** The glyph pass. Cell size follows device pixels; mix follows the scroll. */
function Ascii() {
  const dpr = useThree((s) => s.viewport.dpr);
  const effect = useMemo(() => new AsciiEffect(), []);
  const mix = useRef(sceneState.ascii);
  useEffect(() => {
    effect.cell = Math.round(9 * dpr);
  }, [effect, dpr]);
  useFrame((_, dt) => {
    mix.current += (sceneState.ascii - mix.current) * (1 - Math.exp(-dt * 5));
    effect.mix = mix.current;
  });
  return <primitive object={effect} dispose={null} />;
}

/* ------------------------------------------------------------------ */

export default function Scene3D() {
  const still = useMemo(prefersReducedMotion, []);

  return (
    <Canvas
      className="scene-canvas"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.2, 7.2], fov: 36, near: 0.1, far: 40 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#0d0f12"]} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} />
      <Flow still={still} />
      <Suspense fallback={null}>
        <Environment files={HDRI_URL} environmentIntensity={1} />
        <BlockCube still={still} />
        <ContactShadows position={[0, -2.1, 0]} opacity={0.35} scale={10} blur={2.8} far={4} />
        <Ready />
      </Suspense>
      <EffectComposer disableNormalPass multisampling={4}>
        <Ascii />
        <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.2} intensity={1.2} radius={0.75} />
        <Vignette eskil={false} offset={0.25} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  );
}
