import { useEffect, useState } from "react";
import {
  DEFAULT_GATEWAY,
  DEFAULT_LOCAL_NODE,
  getGateway,
  getLocalMode,
  getLocalNodeUrl,
  getPinataJwt,
  setGateway,
  setLocalMode,
  setLocalNodeUrl,
  setPinataJwt,
} from "../pinata";
import { shortAddress } from "../wallet/connectors";
import Dialog from "./Dialog";

const Settings = ({ account, setSettingsOpen }) => {
  const [jwt, setJwt] = useState("");
  const [gateway, setGw] = useState(DEFAULT_GATEWAY);
  const [localMode, setLocalModeState] = useState(false);
  const [localUrl, setLocalUrlState] = useState(DEFAULT_LOCAL_NODE);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState({ kind: "", text: "" });

  useEffect(() => {
    setJwt(getPinataJwt(account));
    setGw(getGateway(account));
    setLocalModeState(getLocalMode(account));
    setLocalUrlState(getLocalNodeUrl(account));
  }, [account]);

  const save = () => {
    setPinataJwt(account, jwt.trim());
    setGateway(account, gateway.trim());
    setLocalMode(account, localMode);
    setLocalNodeUrl(account, localUrl.trim());
    setStatus({ kind: "ok", text: "Saved to this browser." });
  };

  const testJwt = async () => {
    setTesting(true);
    setStatus({ kind: "", text: "" });
    try {
      const res = await fetch("https://api.pinata.cloud/data/testAuthentication", {
        headers: { Authorization: `Bearer ${jwt.trim()}` },
      });
      setStatus(res.ok ? { kind: "ok", text: "Pinata JWT works." } : { kind: "error", text: `Pinata auth failed (${res.status}).` });
    } catch (e) {
      setStatus({ kind: "error", text: `Network error: ${e.message}` });
    } finally {
      setTesting(false);
    }
  };

  const testLocal = async () => {
    setTesting(true);
    setStatus({ kind: "", text: "" });
    try {
      const res = await fetch(`${localUrl.replace(/\/$/, "")}/api/v0/version`, { method: "POST" });
      if (res.ok) {
        const j = await res.json();
        setStatus({ kind: "ok", text: `Local node OK, Kubo ${j.Version || "?"}` });
      } else {
        setStatus({ kind: "error", text: `Local node returned ${res.status}. Check CORS config.` });
      }
    } catch (e) {
      setStatus({ kind: "error", text: `Can't reach local node (${e.message}). Is it running with CORS allowed for ${window.location.origin}?` });
    } finally {
      setTesting(false);
    }
  };

  const clearJwt = () => {
    setJwt("");
    setPinataJwt(account, "");
    setStatus({ kind: "ok", text: "Pinata JWT cleared." });
  };

  return (
    <Dialog
      title="IPFS settings"
      subtitle={`Stored only in this browser, for ${shortAddress(account) || "no account"}.`}
      onClose={() => setSettingsOpen(false)}
      footer={
        <>
          {localMode ? (
            <button type="button" className="btn" onClick={testLocal} disabled={testing}>
              {testing ? "Testing…" : "Test node"}
            </button>
          ) : (
            <>
              <button type="button" className="btn" onClick={testJwt} disabled={!jwt || testing}>
                {testing ? "Testing…" : "Test JWT"}
              </button>
              <button type="button" className="btn btn--danger" onClick={clearJwt} disabled={!jwt}>
                Clear
              </button>
            </>
          )}
          <span className="spacer" />
          <button type="button" className="btn btn--primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      <div className="segmented" role="radiogroup" aria-label="Upload target">
        <button type="button" role="radio" aria-checked={!localMode} className={!localMode ? "on" : ""} onClick={() => setLocalModeState(false)}>
          Pinata
        </button>
        <button type="button" role="radio" aria-checked={localMode} className={localMode ? "on" : ""} onClick={() => setLocalModeState(true)}>
          Local IPFS node
        </button>
      </div>

      {localMode ? (
        <div className="field">
          <label htmlFor="local-url">Kubo API URL</label>
          <input id="local-url" className="input input--measured" name="kubo-url" autoComplete="url" value={localUrl} onChange={(e) => setLocalUrlState(e.target.value)} placeholder={DEFAULT_LOCAL_NODE} />
          <p className="hint">
            Run Kubo or IPFS Desktop with CORS allowed for <span className="measured">{window.location.origin}</span>. See the README.
          </p>
        </div>
      ) : (
        <div className="field">
          <label htmlFor="jwt">Pinata JWT</label>
          <textarea id="jwt" name="pinata-jwt" autoComplete="off" className="input input--measured" rows={4} value={jwt} onChange={(e) => setJwt(e.target.value)} placeholder="eyJhbGciOi…" spellCheck={false} />
          <p className="hint">
            Create one at{" "}
            <a href="https://app.pinata.cloud/developers/api-keys" target="_blank" rel="noreferrer">
              app.pinata.cloud → API Keys
            </a>{" "}
            with only the <span className="measured">pinFileToIPFS</span> scope.
          </p>
        </div>
      )}

      <div className="field">
        <label htmlFor="gateway">Preferred read gateway</label>
        <input id="gateway" className="input input--measured" name="gateway" autoComplete="url" value={gateway} onChange={(e) => setGw(e.target.value)} placeholder={DEFAULT_GATEWAY} />
        <p className="hint">Falls back to ipfs.io, dweb.link and others if this one fails.</p>
      </div>

      {status.text && (
        <p className={`note note--${status.kind || "plain"}`} role="status">
          {status.text}
        </p>
      )}
    </Dialog>
  );
};

export default Settings;
