/**
 * Sends tokens from the owner's wallet to another wallet.
 *
 * Usage: npm run transfer -- <recipient wallet address> <amount>
 * Example: npm run transfer -- 7xKX...9fQp 12.5
 */

import {
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { fileURLToPath } from "node:url";
import { parseTokenAmount } from "./amounts.js";
import { TOKEN_CONFIG } from "./config.js";
import {
  connectToCluster,
  loadOwnerKeypair,
  resolveMintAddress,
  runScript,
} from "./wallet.js";

/**
 * Transfers `amountInBaseUnits` of the token from `sender` to `recipient`.
 * Creates the recipient's token account first if it does not exist yet
 * (the sender pays its small rent deposit).
 */
export async function transferTokens(
  connection: Connection,
  sender: Keypair,
  mintAddress: PublicKey,
  recipient: PublicKey,
  amountInBaseUnits: bigint,
  decimals: number,
): Promise<string> {
  const senderTokenAccount = getAssociatedTokenAddressSync(
    mintAddress,
    sender.publicKey,
    false,
    TOKEN_2022_PROGRAM_ID,
  );
  // allowOwnerOffCurve = true so that program-owned wallets can receive too.
  const recipientTokenAccount = getAssociatedTokenAddressSync(
    mintAddress,
    recipient,
    true,
    TOKEN_2022_PROGRAM_ID,
  );

  const transaction = new Transaction().add(
    createAssociatedTokenAccountIdempotentInstruction(
      sender.publicKey,
      recipientTokenAccount,
      recipient,
      mintAddress,
      TOKEN_2022_PROGRAM_ID,
    ),
    // "Checked" transfer: the program rejects it if the mint or the decimals
    // do not match, which protects against sending the wrong token or amount.
    createTransferCheckedInstruction(
      senderTokenAccount,
      mintAddress,
      recipientTokenAccount,
      sender.publicKey,
      amountInBaseUnits,
      decimals,
      [],
      TOKEN_2022_PROGRAM_ID,
    ),
  );

  return sendAndConfirmTransaction(connection, transaction, [sender]);
}

async function main(): Promise<void> {
  const [recipientArgument, amountArgument] = process.argv.slice(2);
  if (!recipientArgument || !amountArgument) {
    throw new Error("Usage: npm run transfer -- <recipient address> <amount>");
  }

  const recipient = new PublicKey(recipientArgument);
  const amountInBaseUnits = parseTokenAmount(
    amountArgument,
    TOKEN_CONFIG.decimals,
  );

  const { connection, cluster } = connectToCluster();
  const owner = loadOwnerKeypair();
  const mintAddress = resolveMintAddress();

  console.log(`Network: ${cluster}`);
  console.log(
    `Sending ${amountArgument} ${TOKEN_CONFIG.symbol} to ${recipient.toBase58()}...`,
  );

  const signature = await transferTokens(
    connection,
    owner,
    mintAddress,
    recipient,
    amountInBaseUnits,
    TOKEN_CONFIG.decimals,
  );
  console.log(`Transaction: ${signature}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runScript(main);
}
