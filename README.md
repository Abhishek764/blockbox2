# Blockbox — Decentralized Image Upload & Sharing

Purely decentralized image storage. Users authenticate with **MetaMask** or **Phantom** (EVM mode), upload images to **IPFS via Pinata**, and grant per-address read access through a Solidity smart contract. No backend, no shared secrets — each user holds their own Pinata key in their own browser.

## Architecture

- **Smart contract** (`contracts/Upload.sol`) — stores IPFS CIDs per owner, manages an allowlist of addresses that can read each owner's list.
- **Frontend** (`client/`) — React app. Wallet connect → user pastes their own Pinata JWT into Settings → upload pins file to IPFS → CID is recorded on-chain → viewers fetch the CID list via the contract and load images through a Pinata gateway.
- **No server.** No shared API keys. The Pinata JWT lives only in the user's browser (`localStorage`, keyed by wallet address). Two users sharing the same machine each store their own.

## Wallet support

| Wallet | Detection |
|--------|-----------|
| MetaMask | `window.ethereum` (handles multi-provider arrays) |
| Phantom (EVM) | `window.phantom.ethereum` |

Phantom is used in its EVM mode against the same Ethereum-compatible contract — no separate Solana program.

## Prerequisites

- Node.js 18+
- MetaMask or Phantom browser extension
- A free Pinata account → API key with `pinFileToIPFS` scope (JWT)

## Setup

### 1. Install

```bash
npm install            # repo root: Hardhat + contract tooling
npm --prefix client install
```

### 2. Local chain

```bash
npm run node           # terminal A: Hardhat node on 127.0.0.1:8545, chainId 1337
npm run deploy:local   # terminal B: deploys Upload.sol
npm run client:dev     # terminal C: http://localhost:3000
```

`deploy:*` writes the ABI to `client/src/contracts/Upload.abi.json` and the address to
`client/src/contracts/deployments.json` (keyed by chain id). Both files are committed, so a fresh
clone builds without running Hardhat. In MetaMask add the network `http://127.0.0.1:8545`,
chain id `1337`, and import one of the test accounts the node prints.

### 3. Tests

```bash
npm test                               # contract tests (Hardhat)
CI=true npm --prefix client test       # frontend unit tests
```

## Deploy

### Contract (Sepolia or Polygon Amoy)

```bash
cp .env.example .env   # set DEPLOYER_PRIVATE_KEY and SEPOLIA_RPC_URL (or AMOY_RPC_URL)
npm run deploy:sepolia # or deploy:amoy
git add client/src/contracts && git commit -m "Deploy Upload to Sepolia"
```

Use a throwaway deployer key funded from a faucet. Never commit `.env`.

### Frontend (Vercel or any static host)

The client is a static Create React App build.

- **Vercel:** import the repo, set **Root Directory** to `client`. `client/vercel.json` sets the
  build, output folder, cache headers and basic security headers.
- **Anywhere else:** `npm --prefix client run build` and serve `client/build/`.

Optional environment variables (see `client/.env.example`): `REACT_APP_CONTRACT_ADDRESS` +
`REACT_APP_CHAIN_ID` pin one deployment. Production builds hide the local 1337 deployment.
If the wallet is on a chain with no deployment, the app offers to switch networks.

## Usage

1. **Connect wallet** — click MetaMask or Phantom. If a wallet isn't installed, the button opens its install page.
2. **Open Settings** — paste your Pinata JWT. The "Test JWT" button hits Pinata's `testAuthentication` endpoint. Optionally set a custom gateway URL.
3. **Upload Image** — pick a file, click Upload. The app pins it to IPFS, gets a CID, and calls `Upload.add(account, cid)`. Transaction must confirm before the upload is considered done.
4. **Get Data** — leave the address field blank to view your own images. Enter another wallet's address to view theirs (only works if they've granted you access).
5. **Share** — opens the share modal. Enter an address and click Share to grant access. The "People with access" list shows current grants and a Revoke button per entry.

## IPFS modes

Blockbox stores `ipfs://<cid>` URIs on-chain. The CID is content-addressable — any IPFS gateway can serve the file. Two upload paths:

### Mode A: Pinata (default)

User pastes their own Pinata JWT in Settings. Upload goes to `pinFileToIPFS`. Pinata pins the file to the public IPFS network.

### Mode B: Local IPFS node

Toggle "Use local IPFS node" in Settings. Upload goes to a Kubo HTTP API (default `http://127.0.0.1:5001/api/v0/add`). No third party touches the file.

Setup:
1. Install [Kubo](https://docs.ipfs.tech/install/) or [IPFS Desktop](https://docs.ipfs.tech/install/ipfs-desktop/).
2. Allow CORS for the React dev origin so the browser can POST to the API:
   ```bash
   ipfs config --json API.HTTPHeaders.Access-Control-Allow-Origin '["http://localhost:3000", "https://your-deployed-site.example"]'
   ipfs config --json API.HTTPHeaders.Access-Control-Allow-Methods '["POST"]'
   ipfs daemon
   ```
3. Open Settings → enable Local mode → click "Test node".

### Read-side fallback gateways

Display tries the user-chosen gateway first, then automatically falls back through:
`ipfs.io` → `cloudflare-ipfs.com` → `dweb.link` → `nftstorage.link`. So even if Pinata's gateway is down, images still load.

## Security & decentralization notes

- **Pinata JWT in the browser is unavoidable for a no-backend design.** Each user supplies their own JWT, so a leak only affects that user's pinning quota. Mitigate by minting a JWT scoped to `pinFileToIPFS` only.
- **Files are public.** Anything pinned to IPFS is retrievable by CID. The on-chain ACL only gates who can read *the list of CIDs*, not the files themselves. For private content, encrypt client-side before uploading (not implemented).
- **CIDs only on-chain.** The contract stores CIDs (not full gateway URLs) so gateway choice is decoupled.
- **No tracking.** No analytics, no remote logging. Everything that isn't a blockchain call or a Pinata pin stays in the browser.

## Project layout

```
contracts/Upload.sol              smart contract (per-owner CID lists + allowlist)
test/Upload.test.js               contract tests
scripts/deploy.js                 deploy, then write ABI + deployments.json for the client
client/src/App.js                 wallet session, contract resolution per chain
client/src/components/Landing.js  scroll-driven landing (GSAP ScrollTrigger + Lenis)
client/src/three/Scene3D.js       react-three-fiber scene: 8 glass blocks, graphite flow shader
client/src/components/            upload, gallery, share and settings dialogs, network guard
client/src/contracts/             committed ABI + deployments by chain id
client/src/tokens.css, base.css   design tokens (Console theme) and base rules
client/public/hdri/               studio HDRI from Poly Haven (CC0), see CREDITS.md
```

## License

GPL-3.0 (matches the contract).
