<div align="center">

<img src="client/public/icon-192.png" width="72" alt="Blockbox logo: a metal glass cube" />

# Blockbox

**Your images, your keys, your chain.**
Pin images to IPFS and decide, on-chain, who can see them. No servers, no accounts, no tracking.

[**Open the app**](https://blokbox.vercel.app) · [How it works](#how-it-works) · [Run it locally](#run-it-locally) · [Deploy](#deploy)

[![CI](https://github.com/Abhishek764/blockbox2/actions/workflows/ci.yml/badge.svg)](https://github.com/Abhishek764/blockbox2/actions/workflows/ci.yml)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-orange.svg)](LICENSE)
![Solidity 0.8.24](https://img.shields.io/badge/solidity-0.8.24-363636?logo=solidity)
![React 18](https://img.shields.io/badge/react-18-61dafb?logo=react&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-r169-black?logo=three.js)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?logo=pwa)

<img src="docs/media/hero.jpg" alt="Blockbox landing page: a cube of eight coloured glass blocks drawn in ASCII beside the headline Your images, your keys, your chain." />

</div>

## What it is

Blockbox is a decentralized image vault. You sign in with a wallet, your images go to IPFS, and a small Solidity contract keeps the list of what you stored and who may read it. Share by wallet address and revoke whenever you like.

- **No backend.** The app is a static site. Your Pinata key (or your own IPFS node) stays in your browser.
- **Your wallet is your account.** MetaMask or Phantom in EVM mode. Nothing to sign up for.
- **Access lives on-chain.** Grants and revocations are contract calls anyone can audit.
- **Installable.** Open it in Chrome or Edge and choose *Install app*; it runs in its own window and opens offline.

<table>
  <tr>
    <td><img src="docs/media/story-pin.jpg" alt="Pin to IPFS step: the cube splits into eight coloured glass blocks next to a card pinning a CID." /></td>
    <td><img src="docs/media/story-share.jpg" alt="Share by address step: the amber block leaves the cube next to a card granting access to an address." /></td>
  </tr>
  <tr>
    <td align="center"><sub>Pin: the file goes to IPFS, only its CID goes on-chain</sub></td>
    <td align="center"><sub>Share: grant one address read access</sub></td>
  </tr>
</table>

## How it works

```mermaid
sequenceDiagram
    actor You
    participant App as Blockbox (browser)
    participant IPFS as IPFS (Pinata or Kubo)
    participant Chain as Upload.sol
    actor Friend

    You->>App: Connect wallet
    You->>App: Drop an image
    App->>IPFS: Pin file
    IPFS-->>App: CID
    App->>Chain: add("ipfs://CID")
    You->>Chain: allow(friend)
    Friend->>Chain: display(you)
    Chain-->>Friend: list of CIDs
    Friend->>IPFS: Fetch images by CID
```

### The contract

[`contracts/Upload.sol`](contracts/Upload.sol) is the whole backend:

| Call | Does |
| --- | --- |
| `add(string uri)` | Appends an IPFS URI to the caller's own list. Emits `FileAdded`. |
| `allow(address user)` | Gives one address read access. Emits `AccessGranted`. |
| `disallow(address user)` | Takes that access back. Emits `AccessRevoked`. |
| `display(address owner)` | Returns the list, if you are the owner or were granted access. |
| `shareAccess()` | Your own grants, including revoked ones. |
| `hasAccess(owner, user)` | Whether `user` can read `owner`'s list. |

> [!IMPORTANT]
> Files on IPFS are public to anyone who has the CID. The contract gates the *list* of CIDs, not the bytes. Encrypt before uploading if an image must stay private.

## Run it locally

Requires Node.js 18 or newer and the MetaMask or Phantom browser extension.

```bash
git clone https://github.com/Abhishek764/blockbox2.git
cd blockbox2
npm install
npm --prefix client install

npm run node            # terminal 1: Hardhat chain on 127.0.0.1:8545 (chain id 1337)
npm run deploy:local    # terminal 2: deploy Upload.sol, write ABI + address for the client
npm run client:dev      # terminal 3: app on http://localhost:3000
```

In your wallet, add the network `http://127.0.0.1:8545` with chain id `1337` and import one of the test accounts the node prints. Then open **Settings** in the app and paste a [Pinata](https://app.pinata.cloud) JWT with the `pinFileToIPFS` scope, or switch to a local Kubo node.

<details>
<summary>Using your own IPFS node instead of Pinata</summary>

Install [Kubo](https://docs.ipfs.tech/install/) or IPFS Desktop, allow the app's origin, and start the daemon:

```bash
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Origin '["http://localhost:3000", "https://blokbox.vercel.app"]'
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Methods '["POST"]'
ipfs daemon
```

In **Settings**, choose *Local IPFS node* and press *Test node*. Images are read through your chosen gateway first, then `ipfs.io`, `dweb.link`, `w3s.link` and `4everland.io`.

</details>

### Tests

```bash
npm test                                  # contract tests (Hardhat)
CI=true npm --prefix client test          # client tests (Jest)
```

Both run on every push and pull request in [GitHub Actions](.github/workflows/ci.yml), along with a production build of the client.

## Deploy

### Contract: Sepolia or Polygon Amoy

```bash
cp .env.example .env      # DEPLOYER_PRIVATE_KEY and SEPOLIA_RPC_URL (or AMOY_RPC_URL)
npm run deploy:sepolia    # or: npm run deploy:amoy
git add client/src/contracts
git commit -m "Deploy Upload to Sepolia"
```

The deploy script writes the ABI and the address (keyed by chain id) into `client/src/contracts/`, and the client picks them up on its next build. Use a throwaway key funded from a faucet, and never commit `.env`.

### Front end: Vercel

The client is a static Create React App build with its own [`vercel.json`](client/vercel.json) (cache and security headers, service worker served uncached).

```bash
cd client
vercel link               # once
vercel deploy --prod
```

Or import the repository in the Vercel dashboard with **Root Directory** set to `client`. Any static host works too: `npm --prefix client run build` and serve `client/build/`.

Optional build variables (see [`client/.env.example`](client/.env.example)): `REACT_APP_CONTRACT_ADDRESS` and `REACT_APP_CHAIN_ID` pin one deployment. Production builds ignore the local `1337` deployment unless `REACT_APP_ALLOW_LOCAL` is set.

> [!NOTE]
> The hosted app at [blokbox.vercel.app](https://blokbox.vercel.app) shows *not deployed yet* until a Sepolia or Amoy deployment is committed. Locally everything works against Hardhat.

## Project layout

```
contracts/Upload.sol            the contract: per-owner CID lists and an allowlist
test/Upload.test.js             contract tests
scripts/deploy.js               deploy, then write ABI + deployments.json for the client
client/
  src/App.js                    wallet session, contract lookup per chain, vault layout
  src/components/               landing, upload, gallery, share, settings, preloader
  src/three/                    react-three-fiber scene, colour ASCII post-process
  src/motion/                   scroll state for the 3D scene, smooth scroll, hash scramble
  src/pwa/                      install prompt and service worker registration
  src/contracts/                committed ABI and deployments by chain id
  public/sw.js                  service worker (app shell and hashed assets only)
docs/research/web3-ui.md        notes on the web3 sites that shaped the design
```

## Built with

Solidity and Hardhat · React 18 · ethers v5 · three.js with @react-three/fiber, drei and postprocessing · GSAP ScrollTrigger and Lenis · lucide and web3icons · Pinata or Kubo for IPFS.

## Credits

- Studio HDRI from [Poly Haven](https://polyhaven.com) (CC0), see [`client/public/hdri/CREDITS.md`](client/public/hdri/CREDITS.md).
- Type: Host Grotesk, Newsreader and Atkinson Hyperlegible Mono via Google Fonts.
- Wallet and network marks from [web3icons](https://github.com/0xa3k5/web3icons), interface icons from [lucide](https://lucide.dev).

## License

[GPL-3.0](LICENSE), the same licence as the contract.
