# Security model

## Principle

The safest privilege is one that no longer exists. After deployment, nobody, including the owner, holds any power over the token.

## Ownership and privileges

A Solana token has up to three privileged roles. Here is what happens to each.

| Privilege | What it would allow | State after deployment |
|---|---|---|
| Mint authority | Creating new tokens | Revoked |
| Freeze authority | Blocking any holder's account | Never set |
| Metadata update authority | Changing name, ticker or URI | Revoked |
| Metadata pointer authority | Redirecting where metadata is read from | Never set |

Revocation is permanent: the token program offers no way to restore an authority once it is set to none.

## Atomic deployment

Creation, minting and revocation are one transaction. Solana applies a transaction entirely or not at all, so the token is never observable in a state where someone could still mint.

## No custom on-chain code

The project deploys no program of its own. The token is handled by Solana's Token-2022 program, which is public and has been audited. Consequences:

- No custom logic that could contain a bug or a backdoor.
- No program upgrade authority to protect.
- The code under review is the off-chain scripts in `code/`, which only build standard instructions.

## Key management

- The owner keypair is stored outside the repository (`~/.config/solana/id.json` by default) and `.gitignore` blocks keypair files.
- The mint's own keypair is generated in memory, used once to sign the creation, and discarded. It grants no power afterwards.
- After deployment the owner key controls only the tokens it still holds, like any other holder's key.

## Safeguards in the scripts

- **Test networks only.** The scripts accept `devnet` and `localnet` and refuse anything else, so real funds cannot be spent by mistake.
- **No accidental redeployment.** `create-token` stops if `deployment/deployed.json` already exists.
- **Checked transfers.** Transfers state the mint and decimals, and the program rejects a mismatch.
- **Integer amounts.** Amounts are handled as integers, never as floating-point numbers, so nothing is rounded.
- **Name rule enforced.** Creation fails if the name does not contain `42`.

## How to verify the claims

- `npm run verify` reads the chain and checks each line of the table above, plus supply and name.
- `npm test` creates a token on a local validator, then attempts to mint more, freeze an account and rename the token. Each attempt must be refused.
- An explorer shows the mint and freeze authorities directly on the token's page.

## Known limits

- **Single owner key.** There is no multisig. If the owner key leaks, the tokens it still holds can be stolen. The token's rules (supply, name, no freezing) cannot be affected.
- **Off-chain metadata file.** The URI itself is fixed on-chain, but the JSON file it points to is hosted in the git repository and could be edited there. The on-chain name and ticker cannot.
- **Wallet support.** Token-2022 tokens need a wallet or explorer that supports that program.
- **Devnet.** Devnet is a test network that its operators can reset; it gives no permanence guarantee.
