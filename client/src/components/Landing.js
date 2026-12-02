import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import NetworkEthereum from "@web3icons/react/icons/networks/NetworkEthereum";
import NetworkPolygon from "@web3icons/react/icons/networks/NetworkPolygon";
import { Hammer, HardDrive } from "lucide-react";
import { CHAINS, chainLabel, getChain } from "../config/chains";
import { getDeployment, preferredChainId } from "../contracts";
import { prefersReducedMotion, SCENE_REST, sceneState } from "../motion/sceneState";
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
  storyIn: { x: 1.9, y: 0, scale: 0.95, turn: Math.PI * 0.5, explode: 0, share: 0 },
  connect: { turn: Math.PI, explode: 0, share: 0 },
  pin: { turn: Math.PI * 1.4, explode: 1, share: 0 },
  share: { turn: Math.PI * 1.7, explode: 0.25, share: 1 },
  proof: { x: 1.9, y: 3.8, scale: 0.75, turn: Math.PI * 2.2, explode: 0, share: 0 },
  closing: { x: 1.85, y: 0, scale: 0.95, turn: Math.PI * 3, explode: 0, share: 0 },
};

const Landing = ({ onConnect }) => {
  const root = useRef(null);
  const [step, setStep] = useState(0);
  const reduced = useMemo(prefersReducedMotion, []);
  const chainId = preferredChainId();
  const deployment = getDeployment(chainId);
  const explorer = getChain(chainId)?.explorer;

  useGSAP(
    () => {
      Object.assign(sceneState, BEATS.hero);
      if (reduced) return;

      // Intro: the eight blocks fly together while the copy settles.
      gsap.fromTo(sceneState, { explode: 1.6, scale: 0.7 }, { explode: 0, scale: 1, duration: 2.4, ease: "expo.out" });
      gsap.from(".hero-copy > *", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08, ease: "power3.out", delay: 0.2 });

      const scrub = (trigger, start, end, from, to) =>
        gsap.fromTo(sceneState, { ...from }, {
          ...to,
          ease: "none",
          immediateRender: false,
          scrollTrigger: { trigger, start, end, scrub: 0.8 },
        });

      scrub(".story", "top bottom", "top top", BEATS.hero, BEATS.storyIn);

      const story = gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 1 },
        scrollTrigger: {
          trigger: ".story",
          start: "top top",
          end: "+=240%",
          scrub: 0.8,
          pin: true,
          onUpdate: (self) => setStep(Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length))),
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
    },
    { scope: root, dependencies: [reduced] }
  );

  return (
    <div ref={root} className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Your images, your keys, your chain.</h1>
          <p className="lead">Pin images to IPFS and decide, on-chain, who can see them.</p>
          <WalletConnect onConnect={onConnect} />
        </div>
        <p className="hero-caption">
          <span>Upload.sol on {chainLabel(chainId)}</span>
          {deployment ? (
            explorer ? (
              <a className="measured instrument" href={`${explorer}/address/${deployment.address}`} target="_blank" rel="noreferrer">
                {deployment.address}
              </a>
            ) : (
              <span className="measured instrument">{deployment.address}</span>
            )
          ) : (
            <span>not deployed yet</span>
          )}
        </p>
      </section>

      <section className={`story${reduced ? " is-static" : ""}`} aria-labelledby="story-title">
        <div className="story-copy">
          <h2 id="story-title">How it works</h2>
          <ol className="story-steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className={reduced || i === step ? "is-active" : ""} aria-current={i === step ? "step" : undefined}>
                <span className="story-bar" aria-hidden="true" />
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="proof" aria-labelledby="proof-title">
        <h2 id="proof-title" className="reveal">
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
          <h2 id="closing-title">Open your vault.</h2>
          <p className="lead">Connect a wallet. There is nothing to sign up for.</p>
          <WalletConnect onConnect={onConnect} emphasis="outline" />
        </div>
      </section>
    </div>
  );
};

export default Landing;
