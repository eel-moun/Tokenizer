/**
 * Single source of truth for the token's parameters and the network settings.
 *
 * Everything here is baked into the token at creation time. Once the token is
 * deployed, none of it can be changed, because every authority is revoked.
 */

import { clusterApiUrl } from "@solana/web3.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";

/** Parameters that define the token on-chain. */
export interface TokenConfig {
  /** Display name. The 42 subject requires it to contain "42". */
  name: string;
  /** Ticker shown by wallets and explorers. */
  symbol: string;
  /** Link to the off-chain JSON description (may be empty). */
  uri: string;
  /** Number of decimal places. 9 is the Solana convention. */
  decimals: number;
  /** Total supply in whole tokens. Minted once, never again. */
  totalSupply: bigint;
}

export const TOKEN_CONFIG: TokenConfig = {
  name: "42eel-moun",
  symbol: "42EL",
  // Public raw URL of deployment/metadata.json. It is written on-chain at
  // creation and cannot be changed afterwards.
  uri:
    process.env.TOKEN_METADATA_URI ??
    "https://raw.githubusercontent.com/eel-moun/Tokenizer/main/deployment/metadata.json",
  decimals: 9,
  totalSupply: 42_000_000n,
};

/** Networks this project is allowed to talk to. Mainnet is deliberately absent. */
const RPC_URLS = {
  localnet: "http://127.0.0.1:8899",
  devnet: clusterApiUrl("devnet"),
} as const;

export type Cluster = keyof typeof RPC_URLS;

/**
 * Reads the target network from SOLANA_CLUSTER (default: devnet).
 * Any other value, including "mainnet-beta", is rejected: the subject forbids
 * real money, so the scripts refuse to run anywhere but a test network.
 */
export function getCluster(): Cluster {
  const requested = process.env.SOLANA_CLUSTER ?? "devnet";
  if (requested !== "localnet" && requested !== "devnet") {
    throw new Error(
      `Unsupported SOLANA_CLUSTER "${requested}". Allowed: localnet, devnet.`,
    );
  }
  return requested;
}

export function getRpcUrl(cluster: Cluster): string {
  return RPC_URLS[cluster];
}

/**
 * Path of the owner's keypair file. It lives outside the repository by default
 * (the Solana CLI's standard location) so it cannot be committed by accident.
 */
export function getOwnerKeypairPath(): string {
  const configured =
    process.env.OWNER_KEYPAIR_PATH ?? "~/.config/solana/id.json";
  return configured.startsWith("~")
    ? path.join(os.homedir(), configured.slice(1))
    : path.resolve(configured);
}

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

/** File where the deployed token's address and transaction are recorded. */
export const DEPLOYMENT_RECORD_PATH = path.join(
  repositoryRoot,
  "deployment",
  "deployed.json",
);
