# Tokenizer: 42eel-moun

A fixed-supply token on Solana, built for the 42 "Tokenizer" project.

## Deployed token

| | |
|---|---|
| Network | Solana devnet |
| Name / ticker | 42eel-moun / 42EL |
| Mint address ("contract address") | `GN3oKZZxJ9k4MNMSK1waSG16EfoqVM9jsS6pzxBoUaJG` |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Total supply | 42,000,000 42EL, fixed |
| Explorer | [Solana Explorer](https://explorer.solana.com/address/GN3oKZZxJ9k4MNMSK1waSG16EfoqVM9jsS6pzxBoUaJG?cluster=devnet) · [Solscan](https://solscan.io/token/GN3oKZZxJ9k4MNMSK1waSG16EfoqVM9jsS6pzxBoUaJG?cluster=devnet) |
| Creation transaction | [view](https://explorer.solana.com/tx/5wfxvZpwTvitfy8fHX46UMbaPjDxEKfW7UonTitY7CD5VP2bXGJJy5BWMzD8UNZcppTczRm5NeahEExFYWdqmC2b?cluster=devnet) |

## Repository layout

| Folder | Content |
|---|---|
| [`code/`](code) | Commented TypeScript that creates, verifies and uses the token, plus tests. Three files: `config.ts` (settings), `token.ts` (the logic), `cli.ts` (the commands) |
| [`deployment/`](deployment) | Deployment runbook, metadata, deployment record |
| [`documentation/`](documentation) | [Whitepaper](documentation/whitepaper.md), [usage guide](documentation/usage.md), [security model](documentation/security.md) |

## Choices and reasons

### Blockchain: Solana

The subject leaves the choice of platform open and gives ERC-20 and BEP-20 only as examples. Solana was chosen because:

- Its token standard (SPL) is implemented once, by a shared audited program, instead of being re-written in every project's contract. A whole class of contract bugs disappears.
- It has a free public test network (devnet) with a faucet and public explorers.
- It is the chain I know best, so I can explain every line during the review.

### Standard: SPL token on the Token-2022 program

Token-2022 is the current version of Solana's token program. Its metadata extension stores the name and ticker directly on the token, so no third-party metadata program is needed.

### No custom smart contract

On Solana a token is not a contract: it is an account managed by the shared token program. Writing a custom program would add risk without adding anything this token needs. The reviewed code is therefore the scripts that build and send the standard instructions.

### Ownership: all privileges removed

The full supply (42,000,000) is minted once, then the mint authority and the metadata authority are revoked, and no freeze authority is ever set. All of this happens in one atomic transaction. After that, the owner is an ordinary holder. Details: [security model](documentation/security.md).

### Utility: a plain demonstration currency

The token can be held and transferred, nothing else. A small, verifiable feature set was preferred over mechanics that would need extra on-chain code.

### Language and tools: TypeScript

TypeScript with the official Solana libraries (`@solana/web3.js`, `@solana/spl-token`, `@solana/spl-token-metadata`). Dependencies are kept to those and pinned by a lockfile. Tests use Node's built-in test runner against a local validator.

### Bonus

The multisig bonus was not attempted.

## Quick start

```sh
cd code
npm install
npm run verify      # check the deployed token
npm run balance     # owner's balance
```

Full instructions: [usage guide](documentation/usage.md) and [deployment runbook](deployment/README.md).
