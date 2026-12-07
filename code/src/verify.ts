/**
 * Reads the token's state from the blockchain and checks every security
 * property this project promises. Anyone can run it: it needs no key.
 */

import {
  TOKEN_2022_PROGRAM_ID,
  getMetadataPointerState,
  getMint,
  getTokenMetadata,
} from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import { fileURLToPath } from "node:url";
import { formatTokenAmount } from "./amounts.js";
import { TOKEN_CONFIG, type TokenConfig } from "./config.js";
import { connectToCluster, resolveMintAddress, runScript } from "./wallet.js";

export interface VerificationCheck {
  description: string;
  passed: boolean;
  /** What was actually found on-chain. */
  observed: string;
}

/** An unset authority is reported by the libraries as null, undefined or the all-zero key. */
function isRevoked(authority: PublicKey | null | undefined): boolean {
  return !authority || authority.equals(PublicKey.default);
}

function describeAuthority(authority: PublicKey | null | undefined): string {
  return isRevoked(authority) ? "none" : authority!.toBase58();
}

/** Compares the on-chain token with the expected configuration. */
export async function verifyToken(
  connection: Connection,
  mintAddress: PublicKey,
  expected: TokenConfig,
): Promise<VerificationCheck[]> {
  const mint = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_2022_PROGRAM_ID,
  );
  const metadata = await getTokenMetadata(connection, mintAddress);
  const metadataPointer = getMetadataPointerState(mint);

  const expectedSupply = expected.totalSupply * 10n ** BigInt(expected.decimals);

  return [
    {
      description: "Mint authority is revoked (supply can never grow)",
      passed: isRevoked(mint.mintAuthority),
      observed: describeAuthority(mint.mintAuthority),
    },
    {
      description: "Freeze authority is absent (no account can be frozen)",
      passed: isRevoked(mint.freezeAuthority),
      observed: describeAuthority(mint.freezeAuthority),
    },
    {
      description: "Metadata update authority is revoked (name is final)",
      passed: metadata !== null && isRevoked(metadata.updateAuthority),
      observed: describeAuthority(metadata?.updateAuthority),
    },
    {
      description: "Metadata pointer has no authority and points to the mint",
      passed:
        metadataPointer !== null &&
        isRevoked(metadataPointer.authority) &&
        metadataPointer.metadataAddress?.equals(mintAddress) === true,
      observed: `authority ${describeAuthority(metadataPointer?.authority)}`,
    },
    {
      description: `Total supply is ${expected.totalSupply} tokens`,
      passed: mint.supply === expectedSupply,
      observed: formatTokenAmount(mint.supply, mint.decimals),
    },
    {
      description: `Decimals are ${expected.decimals}`,
      passed: mint.decimals === expected.decimals,
      observed: String(mint.decimals),
    },
    {
      description: `Name is "${expected.name}" and ticker is "${expected.symbol}"`,
      passed:
        metadata?.name === expected.name && metadata?.symbol === expected.symbol,
      observed: `${metadata?.name ?? "?"} / ${metadata?.symbol ?? "?"}`,
    },
  ];
}

async function main(): Promise<void> {
  const { connection, cluster } = connectToCluster();
  const mintAddress = resolveMintAddress();

  console.log(`Network: ${cluster}`);
  console.log(`Mint:    ${mintAddress.toBase58()}\n`);

  const checks = await verifyToken(connection, mintAddress, TOKEN_CONFIG);
  for (const check of checks) {
    const status = check.passed ? "PASS" : "FAIL";
    console.log(`[${status}] ${check.description} (found: ${check.observed})`);
  }

  if (checks.some((check) => !check.passed)) {
    throw new Error("\nVerification failed.");
  }
  console.log("\nAll checks passed.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runScript(main);
}
