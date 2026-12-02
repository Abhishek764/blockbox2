import abi from "./Upload.abi.json";
import deployments from "./deployments.json";

export const UPLOAD_ABI = abi;

const ENV_ADDRESS = (process.env.REACT_APP_CONTRACT_ADDRESS || "").trim();
const ENV_CHAIN_ID = Number(process.env.REACT_APP_CHAIN_ID || 0);
const IS_PROD = process.env.NODE_ENV === "production";
const LOCAL_CHAIN_ID = 1337;
const SEPOLIA_CHAIN_ID = 11155111;

function deployedChainIds() {
  return Object.keys(deployments)
    .map(Number)
    .filter((id) => !(IS_PROD && id === LOCAL_CHAIN_ID && !process.env.REACT_APP_ALLOW_LOCAL));
}

/** Contract deployment for a chain, or null if Blockbox isn't deployed there. */
export function getDeployment(chainId) {
  const id = Number(chainId);
  if (ENV_ADDRESS && (!ENV_CHAIN_ID || ENV_CHAIN_ID === id)) {
    return { address: ENV_ADDRESS, chainId: id };
  }
  if (!deployedChainIds().includes(id)) return null;
  return { ...deployments[String(id)], chainId: id };
}

/** Chain the app asks the wallet to switch to when on an unsupported network. */
export function preferredChainId() {
  if (ENV_CHAIN_ID) return ENV_CHAIN_ID;
  const ids = deployedChainIds();
  // A public build with no testnet deployment yet points people at Sepolia.
  return ids.find((id) => id !== LOCAL_CHAIN_ID) || ids[0] || (IS_PROD ? SEPOLIA_CHAIN_ID : LOCAL_CHAIN_ID);
}
