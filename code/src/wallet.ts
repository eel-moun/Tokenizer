/**
 * Shared helpers for the command-line scripts: network connection, owner
 * keypair loading, and reading/writing the deployment record.
 */

import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import fs from "node:fs";
import {
  DEPLOYMENT_RECORD_PATH,
  getCluster,
  getOwnerKeypairPath,
  getRpcUrl,
  type Cluster,
} from "./config.js";

/** What is saved to deployment/deployed.json after a successful deployment. */
export interface DeploymentRecord {
  network: Cluster;
  mintAddress: string;
  ownerAddress: string;
  ownerTokenAccount: string;
  creationTransaction: string;
  deployedAt: string;
}

/** Opens a connection to the configured test network. */
export function connectToCluster(): { connection: Connection; cluster: Cluster } {
  const cluster = getCluster();
  const connection = new Connection(getRpcUrl(cluster), "confirmed");
  return { connection, cluster };
}

/** Loads the owner's keypair from disk. The secret key never leaves this process. */
export function loadOwnerKeypair(): Keypair {
  const keypairPath = getOwnerKeypairPath();
  if (!fs.existsSync(keypairPath)) {
    throw new Error(
      `No keypair found at ${keypairPath}. Create one with "solana-keygen new" ` +
        "or set OWNER_KEYPAIR_PATH.",
    );
  }
  const secretKeyBytes = JSON.parse(fs.readFileSync(keypairPath, "utf8"));
  return Keypair.fromSecretKey(Uint8Array.from(secretKeyBytes));
}

export function readDeploymentRecord(): DeploymentRecord | null {
  if (!fs.existsSync(DEPLOYMENT_RECORD_PATH)) return null;
  return JSON.parse(fs.readFileSync(DEPLOYMENT_RECORD_PATH, "utf8"));
}

export function writeDeploymentRecord(record: DeploymentRecord): void {
  fs.writeFileSync(
    DEPLOYMENT_RECORD_PATH,
    JSON.stringify(record, null, 2) + "\n",
  );
}

/**
 * Finds the token's mint address: MINT_ADDRESS if set, otherwise the address
 * recorded by the last deployment.
 */
export function resolveMintAddress(): PublicKey {
  const fromEnvironment = process.env.MINT_ADDRESS;
  if (fromEnvironment) return new PublicKey(fromEnvironment);

  const record = readDeploymentRecord();
  if (!record) {
    throw new Error(
      "No deployed token found. Run create-token first or set MINT_ADDRESS.",
    );
  }
  return new PublicKey(record.mintAddress);
}

/** Runs a script's main function and reports failures with a non-zero exit code. */
export function runScript(main: () => Promise<void>): void {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
