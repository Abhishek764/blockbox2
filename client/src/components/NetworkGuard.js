import { useState } from "react";
import { TriangleExclamationPoint } from "lucide-react";
import { chainLabel } from "../config/chains";
import { preferredChainId } from "../contracts";
import { switchChain } from "../wallet/connectors";

const NetworkGuard = ({ status, chainId, error, injected }) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const target = preferredChainId();

  if (status === "checking") {
    return <div className="banner">Checking the contract on {chainLabel(chainId)}…</div>;
  }

  const doSwitch = async () => {
    setBusy(true);
    setMsg("");
    try {
      await switchChain(injected, target);
    } catch (e) {
      setMsg(e?.code === 4001 ? "Switch rejected in wallet." : e.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="banner banner--bad" role="status">
      <TriangleExclamationPoint size={20} strokeWidth={1.75} aria-hidden="true" className="banner-icon" />
      <div className="banner-text">
        <strong>
          {status === "missing"
            ? "Contract not found on this network"
            : `Blockbox isn't deployed on ${chainLabel(chainId)}`}
        </strong>
        <p className="muted">
          {status === "missing"
            ? error || "The configured address has no code. Redeploy or check REACT_APP_CONTRACT_ADDRESS."
            : `Switch your wallet to ${chainLabel(target)} to continue.`}
        </p>
        {msg && <p className="note note--bad">{msg}</p>}
      </div>
      {Number(chainId) !== Number(target) && (
        <button type="button" className="btn" onClick={doSwitch} disabled={busy}>
          {busy ? "Switching…" : `Switch to ${chainLabel(target)}`}
        </button>
      )}
    </div>
  );
};

export default NetworkGuard;
