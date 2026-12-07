# Using the token

All commands run from the `code` folder. Deployment itself is covered in [`deployment/README.md`](../deployment/README.md).

## Setup

```sh
cd code
npm install
export SOLANA_CLUSTER=devnet     # or localnet
```

The scripts find the token through `deployment/deployed.json`. To target another mint, set `MINT_ADDRESS`.

## Commands

| Command | What it does | Needs the owner key |
|---|---|---|
| `npm run create-token` | Creates the token, mints the supply, revokes all authorities | Yes |
| `npm run verify` | Checks supply, name and that every authority is revoked | No |
| `npm run balance -- [wallet]` | Shows a wallet's balance (the owner's by default) | No, if a wallet is given |
| `npm run transfer -- <wallet> <amount>` | Sends tokens from the owner to a wallet | Yes |
| `npm test` | Runs the test suite against a local validator | No |

## A minimal demonstration

```sh
npm run verify                              # every check prints PASS
npm run balance                             # owner holds the supply
solana-keygen new --no-bip39-passphrase -o /tmp/friend.json   # a second wallet
npm run transfer -- "$(solana-keygen pubkey /tmp/friend.json)" 42
npm run balance -- "$(solana-keygen pubkey /tmp/friend.json)" # shows 42 42EL
```

## Receiving tokens in a wallet app

Switch the wallet (for example Phantom or Solflare) to **devnet**, then give the sender your wallet address. The sender's transfer creates your token account automatically.

## Vocabulary for readers coming from Ethereum

| Ethereum / BNB Chain | Solana equivalent here |
|---|---|
| ERC-20 / BEP-20 standard | SPL token standard |
| Token contract address | Mint address |
| `owner` / `onlyOwner` privileges | Mint, freeze and metadata update authorities |
| Renouncing ownership | Setting those authorities to none |
| Testnet | Devnet |
| Etherscan / BscScan | Solana Explorer / Solscan |
