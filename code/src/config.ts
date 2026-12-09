/** The token's settings, and the few helpers every command needs. */

import { Connection, Keypair, PublicKey, clusterApiUrl } from "@solana/web3.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Everything here is written on-chain when the token is created.
 * It is final: all authorities are revoked in the same transaction.
 */
export const TOKEN = {
  name: "42eel-moun",
  symbol: "42EL",
  uri: "https://raw.githubusercontent.com/eel-moun/Tokenizer/main/deployment/metadata.json",
  decimals: 9,
  supply: 42_000_000n, // in whole tokens
};

/** The chain stores whole numbers: one token is 10^decimals base units. */
export const BASE_UNITS_PER_TOKEN = 10n ** BigInt(TOKEN.decimals);

/** The commands only ever talk to devnet, so no real money can be spent. */
export function connectToDevnet(): Connection {
  return new Connection(clusterApiUrl("devnet"), "confirmed");
}

/** Loads the owner's keypair from the Solana CLI's default file, outside the repository. */
export function loadOwner(): Keypair {
  const keypairFile = path.join(os.homedir(), ".config/solana/id.json");
  const secretKey = JSON.parse(fs.readFileSync(keypairFile, "utf8"));
  return Keypair.fromSecretKey(Uint8Array.from(secretKey));
}

/** Where the deployed token's address is recorded. */
export const DEPLOYMENT_FILE = new URL(
  "../../deployment/deployed.json",
  import.meta.url,
);

/** Reads the address of the deployed token. */
export function loadMintAddress(): PublicKey {
  const deployment = JSON.parse(fs.readFileSync(DEPLOYMENT_FILE, "utf8"));
  return new PublicKey(deployment.mintAddress);
}
