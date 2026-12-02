# Web3 UI research: what the best sites do, and what Blockbox takes from them

Reviewed 2026-12-02 in a desktop browser (1536 × 720), hero plus one scroll on each site.

## The seven sites

| Site | What you see | Motion | Colour strategy | Why it works |
| --- | --- | --- | --- | --- |
| **Uniswap** (app.uniswap.org) | The swap widget *is* the hero. No illustration. | Real token icons drift around the widget with depth-of-field blur. | Near-black ground, one hot pink on every action. | The product is usable from the first pixel; the floating tokens say "every asset" without a sentence. |
| **Phantom** (phantom.com) | Headline over a rounded media card; mascot set inline in a headline. | Full-bleed animated colour ribbons; phone mockup rises on scroll. | Lavender brand, colour lives in the media, chrome stays neutral. | Colour is energy inside a frame, not paint on every surface. |
| **Rainbow** (rainbow.me) | Phone pinned on the left, sections scroll on the right. | Each section's asset icon glows in its own colour; side nav tracks the active section. | Black ground; colour comes from the *content* (BTC orange, USDC blue). | The product stays on screen while the story changes around it. |
| **zkSync** (zksync.io) | Wireframe orbital globe of thin rings. | Rings rotate slowly. | Pale lavender, one deep blue for actions. | Line-art geometry reads as "protocol" and "network" with almost no weight. |
| **Celestia** (celestia.org) | Black page, centred type, a 3D fibre-optic tube. | Light streaks race through the tube; headings assemble letter by letter. | Black plus white light with a violet tint. | Light *inside* an object against black is what feels futuristic; flat colour fills never do. |
| **Base** (base.org) | Minimal white page, one blue square as the logo. | Dot-matrix particle fields; figures roll like slot-machine digits when they enter. | One saturated blue, everything else grey. | Data animates as data: numbers that count, grids that pulse. |
| **Arweave** (arweave.org) | Huge monospace headline, numbered tabs. | Almost none. | Black on white, one orange signal on the active tab. | A storage protocol that looks like a ledger; restraint reads as permanence. |

## Patterns that repeat

1. **One saturated signal colour for actions**, everything else neutral (Uniswap pink, Base blue, Arweave orange).
2. **Colour comes from light and content, not from painted surfaces.** Glows inside objects (Celestia), asset colours (Rainbow), blurred tokens (Uniswap).
3. **The product is on screen early.** A working widget (Uniswap), a pinned phone (Rainbow, Phantom).
4. **Data moves like data.** Rolling digits (Base), letters resolving (Celestia), particle grids (Base).
5. **One hero object, slow motion, black or near-black ground** for the technical brands (Celestia, zkSync, Rainbow).
6. **Progress is visible** while a story scrolls (Rainbow side nav, Arweave numbered tabs).

## Blockbox before this pass

| Area | Gap |
| --- | --- |
| Cube | Graphite glass and grey steel only. Strong form, but colourless: nothing *glows*, so it reads heavy rather than alive. |
| Colour | Amber and a soft blue exist but are used sparingly and desaturated; the page reads monochrome. The primary button looks khaki when disabled. |
| Hero | The object is there; the product (a vault of images, a CID, an access grant) is not. |
| Data | Addresses and CIDs are static text. On a web3 product the hashes are the most "web3" thing on screen and they do nothing. |
| Vault screen | Plain dark panels. Correct, but no light, no depth, no sense that the files live on a network. |

## What we apply, and why

| From | Apply to Blockbox | Purpose |
| --- | --- | --- |
| Celestia, Rainbow | **Light inside the cube**: every glass block holds a glowing core in its own hue (cyan, amber, coral, violet, lime), with bloom. | Colour as emitted light; each block is "an image" stored in the box. |
| Uniswap, Base | **One signal per meaning, saturated**: amber for people and the primary action, electric cyan for data (CIDs, chain, contract). | Colour that tells you something, in two hues rather than ten. |
| Rainbow, Uniswap | **Product cards in the story**: a wallet pill, a CID being pinned, an access grant appear beside the cube at each step. | Show the product while the story plays. |
| Base, Celestia | **Hash scramble**: CIDs and addresses resolve from random hex as they appear; counts roll. | Data moves like data. |
| Base | **Dot-matrix grid** in the background shader, lit near the cube. | Structure and "network" texture without decoration. |
| Rainbow, Arweave | **Step progress** on the pinned story. | You always know where you are. |
| All | **Vault as a console**: lit panel edges, HUD corner marks, scan line on the drop zone, tiles with glare on hover, a live status strip (images, people with access, network). | The working screen feels like the same futuristic product. |

## What we do not take

- Logo walls and big funding numbers (Celestia, Base): Blockbox has none, and inventing them would be dishonest.
- Purple-to-blue gradients and full-page colour floods: they date fast and fight readability.
- Cursor-following glows: removed earlier at the owner's request.
