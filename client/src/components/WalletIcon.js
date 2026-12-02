import WalletMetamask from "@web3icons/react/icons/wallets/WalletMetamask";
import WalletPhantom from "@web3icons/react/icons/wallets/WalletPhantom";
import { WALLET_KIND } from "../wallet/connectors";

/** Official MetaMask / Phantom marks from web3icons. */
const WalletIcon = ({ kind, size = 20 }) => {
  const Icon = kind === WALLET_KIND.PHANTOM ? WalletPhantom : WalletMetamask;
  return <Icon variant="branded" size={size} aria-hidden="true" />;
};

export default WalletIcon;
