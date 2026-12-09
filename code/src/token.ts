/**
 * The four things this project does with the token: create it, check it,
 * transfer it and read a balance.
 *
 * No custom on-chain program is involved. Every function only builds standard
 * instructions for Solana's audited Token-2022 program.
 */

import {
  AuthorityType,
  ExtensionType,
  LENGTH_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TYPE_SIZE,
  TokenAccountNotFoundError,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  createSetAuthorityInstruction,
  createTransferCheckedInstruction,
  getAccount,
  getAssociatedTokenAddressSync,
  getMetadataPointerState,
  getMint,
  getMintLen,
  getTokenMetadata,
} from "@solana/spl-token";
import {
  createInitializeInstruction,
  createUpdateAuthorityInstruction,
  pack,
} from "@solana/spl-token-metadata";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { BASE_UNITS_PER_TOKEN, TOKEN } from "./config.js";

/** The address of a wallet's token account ("pocket") for this token. */
export function tokenAccountOf(mint: PublicKey, wallet: PublicKey): PublicKey {
  return getAssociatedTokenAddressSync(mint, wallet, false, TOKEN_2022_PROGRAM_ID);
}

/**
 * Creates the token, mints the whole supply to the owner, then revokes every
 * authority, all in ONE transaction.
 *
 * A transaction is all-or-nothing, so the token never exists in a state where
 * someone could still mint more: it is born with a fixed supply.
 */
export async function createToken(connection: Connection, owner: Keypair) {
  // A fresh address for the token. Its key only signs the creation and is
  // then discarded: it gives no power over the token.
  const mintKeypair = Keypair.generate();
  const mint = mintKeypair.publicKey;
  const ownerTokenAccount = tokenAccountOf(mint, owner.publicKey);

  // The account needs a SOL deposit ("rent") sized for the mint plus its metadata.
  const metadata = { ...TOKEN, mint, updateAuthority: owner.publicKey, additionalMetadata: [] };
  const mintSize = getMintLen([ExtensionType.MetadataPointer]);
  const metadataSize = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const rent = await connection.getMinimumBalanceForRentExemption(mintSize + metadataSize);

  const transaction = new Transaction().add(
    // 1. Allocate the token's account and hand it to the token program.
    SystemProgram.createAccount({
      fromPubkey: owner.publicKey,
      newAccountPubkey: mint,
      space: mintSize,
      lamports: rent,
      programId: TOKEN_2022_PROGRAM_ID,
    }),
    // 2. The metadata lives on the mint itself. No authority (null): the
    //    pointer can never be redirected.
    createInitializeMetadataPointerInstruction(mint, null, mint, TOKEN_2022_PROGRAM_ID),
    // 3. Initialise the mint. Freeze authority is null: no holder can ever be frozen.
    createInitializeMintInstruction(mint, TOKEN.decimals, owner.publicKey, null, TOKEN_2022_PROGRAM_ID),
    // 4. Write the name, ticker and link.
    createInitializeInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mint,
      mint,
      mintAuthority: owner.publicKey,
      updateAuthority: owner.publicKey,
      name: TOKEN.name,
      symbol: TOKEN.symbol,
      uri: TOKEN.uri,
    }),
    // 5. Open the owner's token account and mint the entire supply into it.
    createAssociatedTokenAccountIdempotentInstruction(
      owner.publicKey, ownerTokenAccount, owner.publicKey, mint, TOKEN_2022_PROGRAM_ID,
    ),
    createMintToInstruction(
      mint, ownerTokenAccount, owner.publicKey, TOKEN.supply * BASE_UNITS_PER_TOKEN, [], TOKEN_2022_PROGRAM_ID,
    ),
    // 6. Revoke the mint authority: the supply is fixed forever.
    createSetAuthorityInstruction(
      mint, owner.publicKey, AuthorityType.MintTokens, null, [], TOKEN_2022_PROGRAM_ID,
    ),
    // 7. Revoke the metadata authority: name and ticker are final.
    createUpdateAuthorityInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mint,
      oldAuthority: owner.publicKey,
      newAuthority: null,
    }),
  );

  const signature = await sendAndConfirmTransaction(connection, transaction, [owner, mintKeypair]);
  return { mint, signature };
}

/**
 * Reads the token from the chain and checks each security promise.
 * Returns one line per check: the promise, and whether it holds.
 */
export async function checkToken(connection: Connection, mint: PublicKey) {
  const mintInfo = await getMint(connection, mint, "confirmed", TOKEN_2022_PROGRAM_ID);
  const metadata = await getTokenMetadata(connection, mint);
  const pointer = getMetadataPointerState(mintInfo);

  // A revoked authority is reported as "nothing" or as the all-zero address.
  const isRevoked = (authority?: PublicKey | null) =>
    !authority || authority.equals(PublicKey.default);

  return {
    "Mint authority is revoked (supply cannot grow)": isRevoked(mintInfo.mintAuthority),
    "Freeze authority is absent (no account can be frozen)": isRevoked(mintInfo.freezeAuthority),
    "Metadata authority is revoked (name is final)": isRevoked(metadata?.updateAuthority),
    "Metadata pointer authority is absent": isRevoked(pointer?.authority),
    [`Supply is ${TOKEN.supply} tokens`]: mintInfo.supply === TOKEN.supply * BASE_UNITS_PER_TOKEN,
    [`Decimals are ${TOKEN.decimals}`]: mintInfo.decimals === TOKEN.decimals,
    [`Name is ${TOKEN.name}, ticker is ${TOKEN.symbol}`]:
      metadata?.name === TOKEN.name && metadata?.symbol === TOKEN.symbol,
  };
}

/** Sends tokens from `sender` to `recipient`. The amount is in base units. */
export async function transferTokens(
  connection: Connection,
  sender: Keypair,
  mint: PublicKey,
  recipient: PublicKey,
  amount: bigint,
) {
  const from = tokenAccountOf(mint, sender.publicKey);
  const to = tokenAccountOf(mint, recipient);

  const transaction = new Transaction().add(
    // Open the recipient's token account if they do not have one yet.
    createAssociatedTokenAccountIdempotentInstruction(
      sender.publicKey, to, recipient, mint, TOKEN_2022_PROGRAM_ID,
    ),
    // "Checked": the program rejects the transfer if the mint or decimals are wrong.
    createTransferCheckedInstruction(
      from, mint, to, sender.publicKey, amount, TOKEN.decimals, [], TOKEN_2022_PROGRAM_ID,
    ),
  );
  return sendAndConfirmTransaction(connection, transaction, [sender]);
}

/** A wallet's balance in base units (0 if it never held the token). */
export async function getBalance(connection: Connection, mint: PublicKey, wallet: PublicKey) {
  try {
    const account = await getAccount(
      connection, tokenAccountOf(mint, wallet), "confirmed", TOKEN_2022_PROGRAM_ID,
    );
    return account.amount;
  } catch (error) {
    if (error instanceof TokenAccountNotFoundError) return 0n;
    throw error;
  }
}

/**
 * Converts typed text such as "1.5" into base units. Whole numbers only
 * (bigint), never floating point, so an amount is never rounded.
 */
export function toBaseUnits(text: string): bigint {
  const validAmount = new RegExp(`^\\d+(\\.\\d{1,${TOKEN.decimals}})?$`);
  if (!validAmount.test(text)) throw new Error(`Invalid amount "${text}"`);

  const [whole = "", fraction = ""] = text.split(".");
  return BigInt(whole + fraction.padEnd(TOKEN.decimals, "0"));
}

/** Converts base units back into readable text: 1500000000 becomes "1.5". */
export function fromBaseUnits(amount: bigint): string {
  const whole = amount / BASE_UNITS_PER_TOKEN;
  const fraction = (amount % BASE_UNITS_PER_TOKEN)
    .toString()
    .padStart(TOKEN.decimals, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : `${whole}`;
}
