/**
 * Shows how many tokens a wallet holds.
 *
 * Usage: npm run balance -- [wallet address]
 * Without an address, the owner's wallet is used.
 */

import {
  TOKEN_2022_PROGRAM_ID,
  TokenAccountNotFoundError,
  getAccount,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import { fileURLToPath } from "node:url";
import { formatTokenAmount } from "./amounts.js";
import { TOKEN_CONFIG } from "./config.js";
import {
  connectToCluster,
  loadOwnerKeypair,
  resolveMintAddress,
  runScript,
} from "./wallet.js";

/** Returns the wallet's balance in base units (0 if it never held the token). */
export async function getTokenBalance(
  connection: Connection,
  mintAddress: PublicKey,
  wallet: PublicKey,
): Promise<bigint> {
  const tokenAccount = getAssociatedTokenAddressSync(
    mintAddress,
    wallet,
    true,
    TOKEN_2022_PROGRAM_ID,
  );
  try {
    const account = await getAccount(
      connection,
      tokenAccount,
      "confirmed",
      TOKEN_2022_PROGRAM_ID,
    );
    return account.amount;
  } catch (error) {
    // No token account simply means the wallet holds none of this token.
    if (error instanceof TokenAccountNotFoundError) return 0n;
    throw error;
  }
}

async function main(): Promise<void> {
  const walletArgument = process.argv[2];
  const wallet = walletArgument
    ? new PublicKey(walletArgument)
    : loadOwnerKeypair().publicKey;

  const { connection } = connectToCluster();
  const balance = await getTokenBalance(connection, resolveMintAddress(), wallet);

  console.log(
    `${wallet.toBase58()}: ` +
      `${formatTokenAmount(balance, TOKEN_CONFIG.decimals)} ${TOKEN_CONFIG.symbol}`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runScript(main);
}
