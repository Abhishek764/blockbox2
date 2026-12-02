import { useCallback, useEffect, useState } from "react";
import { ethers } from "ethers";
import { buildGatewayList, extractCid, getGateway } from "../pinata";
import { shortAddress } from "../wallet/connectors";
import { ExternalLink, ImageOff, Images, RefreshCw } from "lucide-react";

const ResilientImage = ({ cid, gateways, index }) => {
  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = `${gateways[idx]}/ipfs/${cid}`;

  const onError = () => {
    if (idx + 1 < gateways.length) setIdx(idx + 1);
    else setFailed(true);
  };

  return (
    <figure className={`tile${loaded ? " is-loaded" : ""}`}>
      <div className="tile-media">
        {failed ? (
          <div className="tile-failed muted">
            <ImageOff size={20} strokeWidth={1.5} aria-hidden="true" />
            Unavailable on every gateway
          </div>
        ) : (
          <img
            src={src}
            alt={`Upload ${index + 1}`}
            width="400"
            height="400"
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={onError}
          />
        )}
      </div>
      <figcaption className="tile-cap">
        <span className="measured instrument" title={cid}>
          {cid.slice(0, 8)}…{cid.slice(-4)}
        </span>
        <a href={src} target="_blank" rel="noreferrer" className="icon-btn icon-btn--sm" aria-label="Open on IPFS gateway">
          <ExternalLink size={14} strokeWidth={1.75} />
        </a>
      </figcaption>
    </figure>
  );
};

const Display = ({ contract, account, refreshKey }) => {
  const [cids, setCids] = useState([]);
  const [status, setStatus] = useState({ kind: "", text: "" });
  const [address, setAddress] = useState("");
  const [viewing, setViewing] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (target) => {
      if (!contract || !account) return;
      const who = (target || "").trim() || account;
      if (!ethers.utils.isAddress(who)) {
        setStatus({ kind: "error", text: "That isn't a valid address." });
        return;
      }
      setLoading(true);
      setStatus({ kind: "", text: "" });
      try {
        const list = await contract.display(who);
        setCids(Array.from(list).map(extractCid).filter(Boolean).reverse());
        setViewing(who);
      } catch (e) {
        setCids([]);
        setViewing(who);
        const denied = /access/i.test(e?.reason || e?.data?.message || e?.message || "");
        setStatus({
          kind: "error",
          text: denied ? `${shortAddress(who)} hasn't shared with you.` : e?.reason || e?.message || String(e),
        });
      } finally {
        setLoading(false);
      }
    },
    [contract, account]
  );

  useEffect(() => {
    load("");
    setAddress("");
  }, [load, refreshKey]);

  const gateways = buildGatewayList(getGateway(account));
  const own = viewing && account && viewing.toLowerCase() === account.toLowerCase();

  return (
    <section className="panel gallery" aria-labelledby="gallery-title">
      <header className="panel-head">
        <h2 id="gallery-title">
          {own || !viewing ? "Your gallery" : <>Shared by <span className="measured person">{shortAddress(viewing)}</span></>}
        </h2>
        <span className="chip chip--cool num">{cids.length} {cids.length === 1 ? "image" : "images"}</span>
      </header>

      <form
        className="lookup"
        onSubmit={(e) => {
          e.preventDefault();
          load(address);
        }}
      >
        <input
          type="text"
          className="input input--measured"
          name="owner"
          autoComplete="off"
          placeholder="0x… address, blank for yours"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          aria-label="Wallet address to view"
          spellCheck={false}
        />
        <button className="btn" type="submit" disabled={!contract || loading}>
          {loading ? "Loading…" : "View"}
        </button>
        <button
          className="icon-btn"
          type="button"
          onClick={() => {
            setAddress("");
            load("");
          }}
          disabled={!contract || loading}
          aria-label="Reload your gallery"
          title="Reload your gallery"
        >
          <RefreshCw size={18} strokeWidth={1.75} />
        </button>
      </form>

      {status.text && (
        <p className={`note note--${status.kind || "plain"}`} role="status">
          {status.text}
        </p>
      )}

      {loading && cids.length === 0 ? (
        <div className="gallery-grid" aria-busy="true" aria-label="Loading images">
          {[0, 1, 2].map((i) => (
            <div key={i} className="tile tile--skeleton" />
          ))}
        </div>
      ) : cids.length > 0 ? (
        <div className="gallery-grid">
          {cids.map((cid, i) => (
            <ResilientImage key={`${cid}-${i}`} cid={cid} gateways={gateways} index={i} />
          ))}
        </div>
      ) : (
        !loading &&
        !status.text && (
          <div className="empty">
            <Images size={28} strokeWidth={1.5} aria-hidden="true" className="drop-glyph" />
            <strong>No images yet</strong>
            <span className="muted">Images you upload and store on-chain appear here.</span>
          </div>
        )
      )}
    </section>
  );
};

export default Display;
