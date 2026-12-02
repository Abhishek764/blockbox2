import { LogOut, Settings2, Share2 } from "lucide-react";
import { getChain } from "../config/chains";
import { shortAddress } from "../wallet/connectors";
import Logo from "./Logo";
import WalletIcon from "./WalletIcon";

const Navbar = ({ account, walletKind, chainId, contractReady, onShare, onSettings, onDisconnect }) => {
  const chain = chainId != null ? getChain(chainId) : null;
  return (
    <header className="nav">
      <a className="wordmark" href="/" aria-label="Blockbox home">
        <Logo />
        <span>Blockbox</span>
      </a>

      {!account && (
        <nav className="nav-links" aria-label="Sections">
          <a className="nav-link hide-sm" href="#story-title">How it works</a>
          <a className="nav-link hide-sm" href="#proof-title">Contract</a>
          <a className="btn btn--primary btn--sm" href="#closing-title">Open vault</a>
        </nav>
      )}

      {account && (
        <div className="nav-actions">
          {chainId != null && (
            <span className={`chip ${contractReady ? "chip--cool" : "chip--bad"}`}>
              {chain ? chain.short : `Chain ${chainId}`}
            </span>
          )}
          <button type="button" className="btn btn--quiet hide-sm" onClick={onShare} disabled={!contractReady}>
            <Share2 size={16} strokeWidth={1.75} aria-hidden="true" /> Share
          </button>
          <button type="button" className="icon-btn" onClick={onSettings} aria-label="IPFS settings" title="IPFS settings">
            <Settings2 size={18} strokeWidth={1.75} />
          </button>
          <span className="wallet-pill" title={account}>
            <WalletIcon kind={walletKind} size={18} />
            <span className="measured person">{shortAddress(account)}</span>
          </span>
          <button type="button" className="icon-btn" onClick={onDisconnect} aria-label="Disconnect wallet" title="Disconnect">
            <LogOut size={18} strokeWidth={1.75} />
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
