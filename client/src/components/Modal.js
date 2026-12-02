import { useCallback, useEffect, useState } from "react";
import { ethers } from "ethers";
import { shortAddress } from "../wallet/connectors";
import Dialog from "./Dialog";

const errText = (e) =>
  e?.code === 4001 || e?.code === "ACTION_REJECTED"
    ? "Rejected in wallet."
    : e?.reason || e?.data?.message || e?.message || String(e);

const Modal = ({ setModalOpen, contract }) => {
  const [accessList, setAccessList] = useState([]);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ kind: "", text: "" });

  const loadAccess = useCallback(async () => {
    if (!contract) return;
    try {
      const list = await contract.shareAccess();
      setAccessList(list.map((entry) => ({ user: entry.user, access: entry.access })));
    } catch (e) {
      setStatus({ kind: "error", text: `Couldn't load access list: ${errText(e)}` });
    }
  }, [contract]);

  useEffect(() => {
    loadAccess();
  }, [loadAccess]);

  const share = async (e) => {
    e.preventDefault();
    const target = address.trim();
    if (!ethers.utils.isAddress(target)) {
      setStatus({ kind: "error", text: "Enter a valid 0x address." });
      return;
    }
    setBusy(true);
    setStatus({ kind: "", text: "Confirm in your wallet…" });
    try {
      const tx = await contract.allow(target);
      setStatus({ kind: "", text: "Waiting for confirmation…" });
      await tx.wait();
      setStatus({ kind: "ok", text: `Access granted to ${shortAddress(target)}.` });
      setAddress("");
      await loadAccess();
    } catch (err) {
      setStatus({ kind: "error", text: `Share failed: ${errText(err)}` });
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (user) => {
    setBusy(true);
    setStatus({ kind: "", text: `Revoking ${shortAddress(user)}…` });
    try {
      const tx = await contract.disallow(user);
      await tx.wait();
      setStatus({ kind: "ok", text: `Revoked ${shortAddress(user)}.` });
      await loadAccess();
    } catch (err) {
      setStatus({ kind: "error", text: `Revoke failed: ${errText(err)}` });
    } finally {
      setBusy(false);
    }
  };

  const active = accessList.filter((a) => a.access);
  const revoked = accessList.filter((a) => !a.access);

  return (
    <Dialog
      title="Share access"
      subtitle="Anyone you add can read your list of CIDs. Files on IPFS are public by CID."
      onClose={() => setModalOpen(false)}
      busy={busy}
    >
      <form className="lookup" onSubmit={share}>
        <input
          type="text"
          className="input input--measured"
          name="grantee"
          autoComplete="off"
          placeholder="0x… address to share with"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          disabled={busy}
          aria-label="Address to share with"
          spellCheck={false}
          autoFocus
        />
        <button className="btn btn--primary" type="submit" disabled={busy}>
          {busy ? "Sharing…" : "Share"}
        </button>
      </form>

      {status.text && (
        <p className={`note note--${status.kind || "plain"}`} role="status">
          {status.text}
        </p>
      )}

      <div className="access-list">
        <div className="access-head">
          <h3>People with access</h3>
          <span className="chip num">{active.length}</span>
        </div>
        {accessList.length === 0 && <p className="muted access-empty">You haven't shared with anyone yet.</p>}
        {[...active, ...revoked].map((a) => (
          <div key={a.user} className="access-row">
            <span className="measured person truncate" title={a.user}>
              {shortAddress(a.user)}
            </span>
            <span className={`chip ${a.access ? "chip--ok" : ""}`}>{a.access ? "Granted" : "Revoked"}</span>
            {a.access ? (
              <button type="button" className="btn btn--sm btn--danger" onClick={() => revoke(a.user)} disabled={busy}>
                Revoke
              </button>
            ) : (
              <span />
            )}
          </div>
        ))}
      </div>
    </Dialog>
  );
};

export default Modal;
