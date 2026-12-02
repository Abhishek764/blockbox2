// Networks Blockbox knows how to talk to. A deployment for the chain must also
// exist in contracts/deployments.json (or REACT_APP_CONTRACT_ADDRESS).
export const CHAINS = {
  1337: {
    id: 1337,
    name: "Hardhat Local",
    short: "Local",
    rpcUrls: ["http://127.0.0.1:8545"],
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    explorer: null,
  },
  11155111: {
    id: 11155111,
    name: "Sepolia",
    short: "Sepolia",
    rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    explorer: "https://sepolia.etherscan.io",
  },
  80002: {
    id: 80002,
    name: "Polygon Amoy",
    short: "Amoy",
    rpcUrls: ["https://rpc-amoy.polygon.technology"],
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
    explorer: "https://amoy.polygonscan.com",
  },
};

export function getChain(chainId) {
  return CHAINS[Number(chainId)] || null;
}

export function chainLabel(chainId) {
  const c = getChain(chainId);
  return c ? c.name : `Chain ${chainId}`;
}
