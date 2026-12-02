import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { getLocalMode, getLocalNodeUrl, getPinataJwt } from "../pinata";
import { ImageUp } from "lucide-react";

const PINATA_URL = "https://api.pinata.cloud/pinning/pinFileToIPFS";
const MAX_BYTES = 25 * 1024 * 1024;

async function uploadToPinata(file, jwt) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await axios.post(PINATA_URL, formData, {
    headers: { Authorization: `Bearer ${jwt}` },
    maxBodyLength: Infinity,
  });
  return res.data.IpfsHash;
}

async function uploadToLocalNode(file, nodeUrl) {
  const formData = new FormData();
  formData.append("file", file);
  const url = `${nodeUrl.replace(/\/$/, "")}/api/v0/add?pin=true&cid-version=1`;
  const res = await fetch(url, { method: "POST", body: formData });
  if (!res.ok) throw new Error(`Local node ${res.status}: ${await res.text()}`);
  const lines = (await res.text()).trim().split("\n").filter(Boolean);
  const last = JSON.parse(lines[lines.length - 1]);
  if (!last.Hash) throw new Error("Local node returned no Hash");
  return last.Hash;
}

const STEPS = ["Pin to IPFS", "Sign transaction", "Confirmed"];

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

const FileUpload = ({ contract, account, onNeedsSettings, onUploaded }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [drag, setDrag] = useState(false);
  const [step, setStep] = useState(-1);
  const [status, setStatus] = useState({ kind: "", text: "" });
  const inputRef = useRef(null);
  const busy = step >= 0 && step < 2;

  useEffect(() => {
    if (!file) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (f) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setStatus({ kind: "error", text: "Only image files are supported." });
      return;
    }
    if (f.size > MAX_BYTES) {
      setStatus({ kind: "error", text: `File is ${formatBytes(f.size)}. Limit is 25 MB.` });
      return;
    }
    setFile(f);
    setStep(-1);
    setStatus({ kind: "", text: "" });
  };

  const submit = async () => {
    if (!file || !contract || !account || busy) return;
    const useLocal = getLocalMode(account);
    const jwt = useLocal ? "" : getPinataJwt(account);
    if (!useLocal && !jwt) {
      setStatus({ kind: "error", text: "Add your Pinata JWT in Settings, or switch to a local IPFS node." });
      onNeedsSettings?.();
      return;
    }

    try {
      setStep(0);
      setStatus({ kind: "", text: useLocal ? "Pinning to your local node…" : "Pinning via Pinata…" });
      const cid = useLocal
        ? await uploadToLocalNode(file, getLocalNodeUrl(account))
        : await uploadToPinata(file, jwt);

      setStep(1);
      setStatus({ kind: "", text: "Confirm the transaction in your wallet…" });
      const tx = await contract.add(`ipfs://${cid}`);
      setStatus({ kind: "", text: "Waiting for confirmation…" });
      await tx.wait();

      setStep(2);
      setStatus({ kind: "ok", text: `Stored on-chain: ${cid.slice(0, 10)}…${cid.slice(-6)}` });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      onUploaded?.();
    } catch (err) {
      setStep(-1);
      const msg =
        err?.code === 4001 || err?.code === "ACTION_REJECTED"
          ? "Transaction rejected in wallet."
          : err?.response?.data?.error?.reason ||
            err?.response?.data?.error ||
            err?.reason ||
            err?.message ||
            String(err);
      setStatus({ kind: "error", text: `Upload failed: ${typeof msg === "string" ? msg : JSON.stringify(msg)}` });
    }
  };

  return (
    <section className="panel upload" aria-labelledby="upload-title">
      <header className="panel-head">
        <h2 id="upload-title">Upload</h2>
        <span className="chip chip--cool">{getLocalMode(account) ? "Local node" : "Pinata"}</span>
      </header>

      <label
        className={`dropzone${drag ? " drag" : ""}${preview ? " has-file" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!busy) pick(e.dataTransfer.files?.[0]);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={!account || busy}
          onChange={(e) => pick(e.target.files?.[0])}
        />
        {preview ? (
          <img src={preview} alt="Selected file preview" className="drop-preview" />
        ) : (
          <span className="drop-empty">
            <ImageUp size={28} strokeWidth={1.5} aria-hidden="true" className="drop-glyph" />
            <strong>Drop an image here</strong>
            <span className="muted">or click to browse, up to 25 MB</span>
          </span>
        )}
      </label>

      {file && (
        <div className="file-meta">
          <span className="truncate" title={file.name}>
            {file.name}
          </span>
          <span className="measured">{formatBytes(file.size)}</span>
        </div>
      )}

      <ol className="stepper" aria-label="Upload progress">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step || step === 2 ? "done" : i === step ? "active" : ""}>
            <span className="stepper-bar" aria-hidden="true" />
            {s}
          </li>
        ))}
      </ol>

      <button type="button" className="btn btn--primary btn--block" onClick={submit} disabled={!file || !contract || busy}>
        {busy ? "Working…" : "Upload & store on-chain"}
      </button>

      {status.text && (
        <p className={`note note--${status.kind || "plain"}`} role={status.kind === "error" ? "alert" : "status"}>
          {status.text}
        </p>
      )}
    </section>
  );
};

export default FileUpload;
