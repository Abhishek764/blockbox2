import { ethers } from "ethers";
import { getChain } from "../config/chains";

export const WALLET_KIND = {
  METAMASK: "metamask",
  PHANTOM: "phantom",
};

function getMetaMaskProvider() {
  const eth = window.ethereum;
  if (!eth) return null;
  if (Array.isArray(eth.providers)) {
    return eth.providers.find((p) => p.isMetaMask) || null;
  }
  return eth.isMetaMask ? eth : null;
}

function getPhantomEvmProvider() {
  return window.phantom?.ethereum || null;
}

export function detectWallets() {
  return {
    metamask: !!getMetaMaskProvider(),
    phantom: !!getPhantomEvmProvider(),
  };
}

async function connectWithInjected(injected, kind) {
  if (!injected) throw new Error(`${kind} not installed`);
  const provider = new ethers.providers.Web3Provider(injected, "any");
  await provider.send("eth_requestAccounts", []);
  const signer = provider.getSigner();
  const address = await signer.getAddress();
  return { kind, injected, provider, signer, address };
}

export async function connectByKind(kind) {
  if (kind === WALLET_KIND.METAMASK) return connectWithInjected(getMetaMaskProvider(), kind);
  if (kind === WALLET_KIND.PHANTOM) return connectWithInjected(getPhantomEvmProvider(), kind);
  throw new Error(`Unknown wallet kind: ${kind}`);
}

/** Ask the wallet to switch chains, adding the chain first if it doesn't know it. */
export async function switchChain(injected, chainId) {
  const hexId = ethers.utils.hexValue(Number(chainId));
  try {
    await injected.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hexId }] });
  } catch (err) {
    const unknownChain = err?.code === 4902 || err?.data?.originalError?.code === 4902;
    const chain = getChain(chainId);
    if (!unknownChain || !chain) throw err;
    await injected.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: hexId,
          chainName: chain.name,
          rpcUrls: chain.rpcUrls,
          nativeCurrency: chain.nativeCurrency,
          blockExplorerUrls: chain.explorer ? [chain.explorer] : undefined,
        },
      ],
    });
  }
}

export function shortAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Stable hue pair from an address, for avatar gradients. */
export function addressHues(address) {
  const hex = (address || "0x0").slice(2, 14).padEnd(12, "0");
  return [parseInt(hex.slice(0, 6), 16) % 360, parseInt(hex.slice(6, 12), 16) % 360];
}
