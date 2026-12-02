import { useEffect, useState } from "react";
import { detectWallets, WALLET_KIND } from "../wallet/connectors";
import WalletIcon from "./WalletIcon";

const WALLETS = [
  { kind: WALLET_KIND.METAMASK, name: "MetaMask", install: "https://metamask.io/download/" },
  { kind: WALLET_KIND.PHANTOM, name: "Phantom", install: "https://phantom.app/download" },
];

const WalletConnect = ({ onConnect, emphasis = "primary" }) => {
  const [installed, setInstalled] = useState({ metamask: false, phantom: false });
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // Some extensions inject after load; check twice.
    setInstalled(detectWallets());
    const t = setTimeout(() => setInstalled(detectWallets()), 600);
    return () => clearTimeout(t);
  }, []);

  const handle = async (w) => {
    if (!installed[w.kind]) {
      window.open(w.install, "_blank", "noopener,noreferrer");
      return;
    }
    setError("");
    setBusy(w.kind);
    try {
      await onConnect(w.kind);
    } catch (e) {
      setError(e?.code === 4001 ? "Request rejected in wallet." : e.message || String(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="connect">
      <div className="connect-actions">
        {WALLETS.map((w, i) => (
          <button
            key={w.kind}
            type="button"
            className={`btn btn--lg ${i === 0 && emphasis === "primary" ? "btn--primary" : ""}`}
            disabled={busy !== null}
            onClick={() => handle(w)}
          >
            <WalletIcon kind={w.kind} size={20} />
            {busy === w.kind ? "Connecting…" : installed[w.kind] ? `Connect ${w.name}` : `Install ${w.name}`}
          </button>
        ))}
      </div>
      {error && (
        <p className="note note--bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export default WalletConnect;
