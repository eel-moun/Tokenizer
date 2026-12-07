# Deployment runbook

Everything needed to deploy the token on Solana **devnet**. No real money is involved.

| File | Purpose |
|---|---|
| `.env.example` | The environment variables the scripts read |
| `metadata.json` | Off-chain description the token's URI points to |
| `deployed.json` | Written by the deployment: network, mint address, transaction |

## Prerequisites

- Node.js 20 or newer
- The Solana CLI (`solana`, `solana-keygen`, `solana-test-validator`)

## 1. Install dependencies

```sh
cd code
npm install
```

## 2. Create the owner keypair and fund it with test SOL

```sh
solana-keygen new                # writes ~/.config/solana/id.json
solana config set --url devnet
solana address                   # prints the wallet address to fund
```

Devnet no longer hands out test SOL from the command line (`solana airdrop` answers "The RPC faucet is closed on this cluster"). Paste the wallet address into the web faucet at https://faucet.solana.com instead. Deployment costs well under 0.1 SOL.

The keypair stays outside the repository. Never commit it.

## 3. Test on a local validator first

```sh
solana-test-validator --reset    # terminal 1
cd code && npm test              # terminal 2
```

## 4. Check the metadata URI

The URI in `code/src/config.ts` points to `deployment/metadata.json` on the `main` branch of the GitHub repository. Make sure the repository is pushed and public, and that the URL opens in a browser.

This value is written on-chain and is final. To use another URL, set `TOKEN_METADATA_URI` before deploying.

## 5. Deploy

```sh
cd code
npm run create-token
```

One transaction creates the token, mints the full supply to the owner and revokes every authority.
The mint address is saved in `deployment/deployed.json`.

## 6. Verify

```sh
npm run verify
```

Then open the mint address on an explorer, with the cluster set to devnet:

- `https://explorer.solana.com/address/<mint address>?cluster=devnet`
- `https://solscan.io/token/<mint address>?cluster=devnet`

## 7. Record the result

Copy the mint address and network into the root `README.md`, and commit `deployed.json`.
