import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { ethers } from "ethers";
import Navbar from "./components/Navbar";
import Landing from "./components/Landing";
import FileUpload from "./components/FileUpload";
import Display from "./components/Display";
import Modal from "./components/Modal";
import Settings from "./components/Settings";
import NetworkGuard from "./components/NetworkGuard";
import Preloader from "./components/Preloader";
import { connectByKind } from "./wallet/connectors";
import { getDeployment, UPLOAD_ABI } from "./contracts";
import { chainLabel, getChain } from "./config/chains";
import { useSmoothScroll } from "./motion/useSmoothScroll";
import "./App.css";

const Scene3D = lazy(() => import("./three/Scene3D"));

const STORAGE_KIND_KEY = "wallet_kind";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

const IDLE = { contract: null, status: "idle", error: "", address: "" };

function App() {
  const [session, setSession] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [chain, setChainState] = useState(IDLE);
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [webgl] = useState(() => hasWebGL());

  const connect = useCallback(async (kind) => {
    const s = await connectByKind(kind);
    const net = await s.provider.getNetwork();
    setSession(s);
    setChainId(net.chainId);
    localStorage.setItem(STORAGE_KIND_KEY, s.kind);
  }, []);

  const disconnect = useCallback(() => {
    setSession(null);
    setChainId(null);
    localStorage.removeItem(STORAGE_KIND_KEY);
  }, []);

  // Reconnect silently if the user connected before.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KIND_KEY);
    if (saved) connect(saved).catch(() => localStorage.removeItem(STORAGE_KIND_KEY));
  }, [connect]);

  // Wallet events: simplest correct behaviour is a reload.
  useEffect(() => {
    const injected = session?.injected;
    if (!injected) return undefined;
    const reload = () => window.location.reload();
    injected.on?.("chainChanged", reload);
    injected.on?.("accountsChanged", reload);
    return () => {
      injected.removeListener?.("chainChanged", reload);
      injected.removeListener?.("accountsChanged", reload);
    };
  }, [session]);

  // Resolve the contract for the current chain and check it really exists.
  useEffect(() => {
    if (!session || chainId == null) {
      setChainState(IDLE);
      return undefined;
    }
    const dep = getDeployment(chainId);
    if (!dep) {
      setChainState({ ...IDLE, status: "wrong-network" });
      return undefined;
    }
    let cancelled = false;
    setChainState({ ...IDLE, status: "checking" });
    session.provider
      .getCode(dep.address)
      .then((code) => {
        if (cancelled) return;
        if (!code || code === "0x") {
          setChainState({
            ...IDLE,
            status: "missing",
            error: `No Blockbox contract at ${dep.address} on ${chainLabel(chainId)}. Redeploy it.`,
          });
          return;
        }
        setChainState({
          contract: new ethers.Contract(dep.address, UPLOAD_ABI, session.signer),
          status: "ready",
          error: "",
          address: dep.address,
        });
      })
      .catch((e) => {
        if (!cancelled) setChainState({ ...IDLE, status: "missing", error: e.message || String(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [session, chainId]);

  const account = session?.address || "";
  useSmoothScroll(!account);
  const ready = chain.status === "ready";
  const explorer = getChain(chainId)?.explorer;

  return (
    <>
      <Preloader ready={webgl && !account ? undefined : false} />
      {!account && (
        <div className="scene-layer" aria-hidden="true">
          {webgl && (
            <Suspense fallback={null}>
              <Scene3D />
            </Suspense>
          )}
        </div>
      )}

      <div className="crosshairs" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className="frame">
        <Navbar
          account={account}
          walletKind={session?.kind}
          chainId={chainId}
          contractReady={ready}
          onShare={() => setModalOpen(true)}
          onSettings={() => setSettingsOpen(true)}
          onDisconnect={disconnect}
        />

        <main className="main">
          {!account ? (
            <Landing onConnect={connect} />
          ) : (
            <section className="vault">
              <header className="vault-head">
                <div>
                  <h1>Your vault</h1>
                  <p className="muted">Images pinned to IPFS, indexed on {chainLabel(chainId)}.</p>
                </div>
                {ready && (
                  <dl className="vault-meta">
                    <dt>Contract</dt>
                    <dd>
                      {explorer ? (
                        <a className="measured instrument" href={`${explorer}/address/${chain.address}`} target="_blank" rel="noreferrer">
                          {chain.address.slice(0, 10)}…{chain.address.slice(-6)}
                        </a>
                      ) : (
                        <span className="measured instrument">
                          {chain.address.slice(0, 10)}…{chain.address.slice(-6)}
                        </span>
                      )}
                    </dd>
                  </dl>
                )}
                <button type="button" className="btn show-sm" onClick={() => setModalOpen(true)} disabled={!ready}>
                  Share
                </button>
              </header>

              {!ready && (
                <NetworkGuard status={chain.status} chainId={chainId} error={chain.error} injected={session.injected} />
              )}

              <div className="panels vault-grid">
                <FileUpload
                  account={account}
                  contract={chain.contract}
                  onNeedsSettings={() => setSettingsOpen(true)}
                  onUploaded={() => setRefreshKey((k) => k + 1)}
                />
                <Display contract={chain.contract} account={account} refreshKey={refreshKey} />
              </div>
            </section>
          )}
        </main>

        <footer className="footer">
          <span>Blockbox is open source under GPL-3.0.</span>
          <span>No servers, no tracking. Keys stay in your browser.</span>
        </footer>
      </div>

      {modalOpen && ready && <Modal setModalOpen={setModalOpen} contract={chain.contract} />}
      {settingsOpen && account && <Settings account={account} setSettingsOpen={setSettingsOpen} />}
    </>
  );
}

export default App;
