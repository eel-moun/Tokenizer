# 42eel-moun whitepaper

## What it is

42eel-moun (ticker `42EL`) is a fungible token on the Solana blockchain. It is a demonstration currency: it shows what a correct and secure token looks like, and claims nothing more. It has no monetary value and lives on devnet, Solana's public test network.

## Properties

| Property | Value |
|---|---|
| Name | 42eel-moun |
| Ticker | 42EL |
| Standard | SPL token (Token-2022 program) |
| Decimals | 9 |
| Total supply | 42,000,000 42EL, fixed |
| Network | Solana devnet |

## Supply and distribution

The entire supply is minted once, at creation, into the owner's wallet. In the same transaction the ability to mint is destroyed. No more 42EL can ever be created, by anyone.

From there, the owner distributes tokens with ordinary transfers. The owner has no special power: it is simply the first holder.

## What holders can rely on

- **No inflation.** The mint authority is revoked.
- **No freezing.** The token was created without a freeze authority, so no one can block an account.
- **No renaming.** The metadata update authority is revoked.
- **No hidden logic.** There is no custom program. The token is managed only by Solana's standard token program, which is public and audited.

Each of these can be checked by anyone on a blockchain explorer or with `npm run verify`.

## What it can do

- Be held in any Solana wallet that supports Token-2022.
- Be transferred between wallets, down to 0.000000001 42EL.
- Be inspected publicly: supply, holders and every transfer are visible on-chain.

## What it deliberately does not do

- No governance, staking, fees or burning mechanics.
- No multisignature control (the project's bonus part was not attempted).
- No value: it must not be sold or presented as an investment.
