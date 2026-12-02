import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import NetworkEthereum from "@web3icons/react/icons/networks/NetworkEthereum";
import NetworkPolygon from "@web3icons/react/icons/networks/NetworkPolygon";
import WalletMetamask from "@web3icons/react/icons/wallets/WalletMetamask";
import { Hammer, HardDrive, ImageUp, KeyRound } from "lucide-react";
import { CHAINS, chainLabel, getChain } from "../config/chains";
import { getDeployment, preferredChainId } from "../contracts";
import { prefersReducedMotion, SCENE_REST, sceneState } from "../motion/sceneState";
import { whenLoaded } from "../motion/loadState";
import Scramble from "../motion/Scramble";
import WalletConnect from "./WalletConnect";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STEPS = [
  {
    title: "Connect a wallet",
    body: "MetaMask or Phantom in EVM mode. Your address is your account; there is no sign-up.",
  },
  {
    title: "Pin to IPFS",
    body: "Images go to IPFS through your own Pinata key or your own Kubo node. Only the CID is stored on-chain.",
  },
  {
    title: "Share by address",
    body: "Grant or revoke read access per address. The allowlist lives in a contract anyone can read.",
  },
];

// What the product shows at each step. The addresses are Hardhat's public
// test accounts and the CID is the IPFS docs example, not user data.
function StepCard({ index, active }) {
  if (index === 0) {
    return (
      <>
        <div className="step-card-head">
          <WalletMetamask variant="branded" size={20} aria-hidden="true" />
          <span>MetaMask</span>
          <span className="chip chip--cool">Connected</span>
        </div>
        <dl className="step-card-rows">
          <div>
            <dt>Account</dt>
            <dd><Scramble className="measured person" text="0xf39F…2266" play={active} /></dd>
          </div>
          <div>
            <dt>Network</dt>
            <dd>Hardhat Local <span className="measured muted">1337</span></dd>
          </div>
        </dl>
      </>
    );
  }
  if (index === 1) {
    return (
      <>
        <div className="step-card-head">
          <ImageUp size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>Pinning to IPFS</span>
          <span className="chip chip--cool">Pinata</span>
        </div>
        <div className="step-card-meter" aria-hidden="true">
          <span />
        </div>
        <dl className="step-card-rows">
          <div>
            <dt>CID</dt>
            <dd><Scramble className="measured instrument" text="bafybeigdyrzt…55fbzdi" play={active} duration={1300} /></dd>
          </div>
          <div>
            <dt>Call</dt>
            <dd className="measured">add(uri)</dd>
          </div>
        </dl>
      </>
    );
  }
  return (
    <>
      <div className="step-card-head">
        <KeyRound size={18} strokeWidth={1.75} aria-hidden="true" />
        <span>Share access</span>
        <span className="chip chip--person">Granted</span>
      </div>
      <dl className="step-card-rows">
        <div>
          <dt>To</dt>
          <dd><Scramble className="measured person" text="0x7099…79C8" play={active} /></dd>
        </div>
        <div>
          <dt>Call</dt>
          <dd className="measured">allow(address)</dd>
        </div>
      </dl>
    </>
  );
}

const CALLS = [
  { sig: "add(uri)", body: "Append an IPFS URI to your own list." },
  { sig: "allow(address)", body: "Give one address read access." },
  { sig: "disallow(address)", body: "Take that access back." },
  { sig: "display(owner)", body: "Read a list you own or were granted." },
];

const NETWORK_ICON = {
  11155111: <NetworkEthereum variant="branded" size={22} aria-hidden="true" />,
  80002: <NetworkPolygon variant="branded" size={22} aria-hidden="true" />,
  1337: <Hammer size={20} strokeWidth={1.75} aria-hidden="true" />,
};

// Keyframes for the cube, one per beat of the page.
const BEATS = {
  hero: { ...SCENE_REST },
  // ascii: 1 = the cube drawn as data, 0 = resolved into real glass.
  // Reached by the end of the hero scroll: already turning, parting, resolving.
  storyIn: { x: 1.9, y: 0, scale: 1.05, turn: Math.PI * 0.6, explode: 0.22, share: 0, ascii: 0.7 },
  connect: { turn: Math.PI, explode: 0, share: 0, ascii: 0.4 },
  pin: { turn: Math.PI * 1.4, explode: 1, share: 0, ascii: 0 },
  share: { turn: Math.PI * 1.7, explode: 0.25, share: 1, ascii: 0 },
  proof: { x: 1.9, y: 3.8, scale: 0.75, turn: Math.PI * 2.2, explode: 0, share: 0, ascii: 1 },
  closing: { x: 1.85, y: 0, scale: 0.95, turn: Math.PI * 3, explode: 0, share: 0, ascii: 0 },
};

const Landing = ({ onConnect }) => {
  const root = useRef(null);
  const storyRef = useRef(null);
  const [step, setStep] = useState(0);
  const reduced = useMemo(prefersReducedMotion, []);
  const chainId = preferredChainId();
  const deployment = getDeployment(chainId);
  const explorer = getChain(chainId)?.explorer;

  useGSAP(
    () => {
      Object.assign(sceneState, BEATS.hero);
      if (reduced) return;

      // Intro, once the preloader lifts: the eight blocks fly together while
      // the copy settles. Held apart until then so it plays in view.
      Object.assign(sceneState, { explode: 1.6, scale: 0.7 });
      const intro = gsap.timeline({ paused: true });
      intro
        .to(sceneState, { explode: 0, scale: 1, duration: 2.4, ease: "expo.out" }, 0)
        .from(".hero-copy > *", { y: 32, autoAlpha: 0, duration: 1.1, stagger: 0.09, ease: "power3.out" }, 0.15);
      const offLoaded = whenLoaded(() => intro.play());

      const scrub = (trigger, start, end, from, to) =>
        gsap.fromTo(sceneState, { ...from }, {
          ...to,
          ease: "none",
          immediateRender: false,
          scrollTrigger: { trigger, start, end, scrub: 0.8 },
        });

      // From the first scroll: the cube answers while the hero copy leaves.
      scrub(".hero", "top top", "bottom top", BEATS.hero, BEATS.storyIn);
      const heroOut = { trigger: ".hero", start: "top top", end: "75% top", scrub: 0.6 };
      gsap.to(".hero-copy", { autoAlpha: 0, y: -48, ease: "none", scrollTrigger: heroOut });
      gsap.to(".hero h1 .line", { yPercent: (i) => -45 * (i + 1), ease: "none", scrollTrigger: heroOut });
      gsap.to(".hero-caption", { autoAlpha: 0, ease: "none", scrollTrigger: { ...heroOut, end: "35% top" } });

      const story = gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 1 },
        scrollTrigger: {
          trigger: ".story",
          start: "top top",
          end: "+=240%",
          scrub: 0.8,
          pin: true,
          onUpdate: (self) => {
            const at = Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length));
            setStep(at);
            // Fill of the active step's bar, written straight to CSS: no re-render.
            const local = Math.min(1, Math.max(0, self.progress * STEPS.length - at));
            storyRef.current?.style.setProperty("--step-p", local.toFixed(3));
          },
        },
      });
      story
        .fromTo(sceneState, { ...BEATS.storyIn }, { ...BEATS.connect, immediateRender: false })
        .to(sceneState, BEATS.pin)
        .to(sceneState, BEATS.share);

      scrub(".proof", "top bottom", "top 15%", { ...BEATS.storyIn, ...BEATS.share }, BEATS.proof);
      scrub(".closing", "top bottom", "center center", BEATS.proof, BEATS.closing);

      gsap.utils.toArray(".reveal").forEach((el) => {
        gsap.from(el, {
          y: 32,
          autoAlpha: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      return () => offLoaded();
    },
    { scope: root, dependencies: [reduced] }
  );

  return (
    <div ref={root} className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            <span className="line">Your images,</span> <span className="line">your keys,</span>{" "}
            <span className="line">your chain.</span>
          </h1>
          <p className="lead">Pin images to IPFS and decide, on-chain, who can see them.</p>
          <WalletConnect onConnect={onConnect} />
        </div>
        <p className="hero-caption">
          <span>Upload.sol on {chainLabel(chainId)}</span>
          {deployment ? (
            explorer ? (
              <a className="measured instrument" href={`${explorer}/address/${deployment.address}`} target="_blank" rel="noreferrer">
                <Scramble text={deployment.address} duration={1400} />
              </a>
            ) : (
              <Scramble className="measured instrument" text={deployment.address} duration={1400} />
            )
          ) : (
            <span>not deployed yet</span>
          )}
        </p>
      </section>

      <section ref={storyRef} className={`story ${reduced ? "is-static" : "is-live"}`} aria-labelledby="story-title">
        <div className="story-copy">
          <h2 id="story-title">
            <span className="sec-num" aria-hidden="true">01</span>
            How it works
          </h2>
          <ol className="story-steps">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className={reduced || i === step ? "is-active" : i < step ? "is-done" : ""}
                aria-current={i === step ? "step" : undefined}
              >
                <span className="story-bar" aria-hidden="true" />
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                  <div className="step-card">
                    <StepCard index={i} active={reduced || i === step} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="proof" aria-labelledby="proof-title">
        <h2 id="proof-title" className="reveal">
          <span className="sec-num" aria-hidden="true">02</span>
          One contract, four calls.
        </h2>
        <div className="panels proof-grid reveal">
          <div className="proof-panel">
            <h3>Upload.sol</h3>
            <dl className="calls">
              {CALLS.map((c) => (
                <div key={c.sig} className="call">
                  <dt className="measured instrument">{c.sig}</dt>
                  <dd>{c.body}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="proof-panel">
            <h3>Where it runs</h3>
            <ul className="networks">
              {Object.values(CHAINS).map((c) => {
                const dep = getDeployment(c.id);
                return (
                  <li key={c.id}>
                    <span className="network-icon">{NETWORK_ICON[c.id]}</span>
                    <span className="network-name">{c.name}</span>
                    <span className="measured muted">{c.id}</span>
                    <span className={`chip ${dep ? "chip--cool" : ""}`}>{dep ? "Deployed" : "Not deployed"}</span>
                  </li>
                );
              })}
              <li>
                <span className="network-icon">
                  <HardDrive size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="network-name">IPFS</span>
                <span className="muted">Pinata or your own Kubo node</span>
                <span />
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="closing" aria-labelledby="closing-title">
        <div className="closing-copy reveal">
          <h2 id="closing-title">
            <span className="sec-num" aria-hidden="true">03</span>
            Open your vault.
          </h2>
          <p className="lead">Connect a wallet. There is nothing to sign up for.</p>
          <WalletConnect onConnect={onConnect} emphasis="outline" />
        </div>
      </section>
    </div>
  );
};

export default Landing;
