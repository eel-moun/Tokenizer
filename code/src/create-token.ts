/**
 * Creates the token, mints the whole supply to the owner, and then gives up
 * every privilege, all in a single atomic transaction.
 *
 * "Atomic" means the network applies all the steps or none of them. There is
 * therefore no moment at which the token exists with a live mint authority:
 * the first time anyone can see it, it is already fixed-supply and immutable.
 *
 * No custom on-chain program is deployed. The token is an account managed by
 * Solana's audited Token-2022 program, which is the SPL token standard.
 */

import {
  AuthorityType,
  ExtensionType,
  LENGTH_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TYPE_SIZE,
  createAssociatedTokenAccountInstruction,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  createSetAuthorityInstruction,
  getAssociatedTokenAddressSync,
  getMintLen,
} from "@solana/spl-token";
import {
  createInitializeInstruction,
  createUpdateAuthorityInstruction,
  pack,
  type TokenMetadata,
} from "@solana/spl-token-metadata";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { fileURLToPath } from "node:url";
import { TOKEN_CONFIG, type TokenConfig } from "./config.js";
import {
  connectToCluster,
  loadOwnerKeypair,
  readDeploymentRecord,
  runScript,
  writeDeploymentRecord,
} from "./wallet.js";

export interface CreatedToken {
  mintAddress: PublicKey;
  ownerTokenAccount: PublicKey;
  transactionSignature: string;
}

/**
 * Creates the fixed-supply token described by `tokenConfig`.
 *
 * @param owner Pays the fees and receives the entire supply. Holds the mint
 *              and metadata authorities only inside this one transaction.
 */
export async function createFixedSupplyToken(
  connection: Connection,
  owner: Keypair,
  tokenConfig: TokenConfig,
): Promise<CreatedToken> {
  if (!tokenConfig.name.includes("42")) {
    throw new Error('The token name must contain "42".');
  }

  // A fresh address for the token. Its secret key is only needed to sign the
  // creation and is discarded afterwards: it grants no power over the token.
  const mintKeypair = Keypair.generate();
  const mintAddress = mintKeypair.publicKey;

  const metadata: TokenMetadata = {
    mint: mintAddress,
    updateAuthority: owner.publicKey,
    name: tokenConfig.name,
    symbol: tokenConfig.symbol,
    uri: tokenConfig.uri,
    additionalMetadata: [],
  };

  // The account is allocated with room for the mint and its metadata pointer.
  // The metadata itself is appended by the token program, so we only prepay
  // the rent for it here.
  const mintAccountSize = getMintLen([ExtensionType.MetadataPointer]);
  const metadataSize = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const rentLamports = await connection.getMinimumBalanceForRentExemption(
    mintAccountSize + metadataSize,
  );

  const ownerTokenAccount = getAssociatedTokenAddressSync(
    mintAddress,
    owner.publicKey,
    false,
    TOKEN_2022_PROGRAM_ID,
  );

  const totalSupplyInBaseUnits =
    tokenConfig.totalSupply * 10n ** BigInt(tokenConfig.decimals);

  const transaction = new Transaction().add(
    // 1. Allocate the token's account.
    SystemProgram.createAccount({
      fromPubkey: owner.publicKey,
      newAccountPubkey: mintAddress,
      space: mintAccountSize,
      lamports: rentLamports,
      programId: TOKEN_2022_PROGRAM_ID,
    }),
    // 2. Declare that the metadata is stored on the mint itself. The pointer
    //    has no authority (null), so it can never be redirected elsewhere.
    createInitializeMetadataPointerInstruction(
      mintAddress,
      null,
      mintAddress,
      TOKEN_2022_PROGRAM_ID,
    ),
    // 3. Initialise the mint. Freeze authority is null: no account holding
    //    this token can ever be frozen.
    createInitializeMintInstruction(
      mintAddress,
      tokenConfig.decimals,
      owner.publicKey,
      null,
      TOKEN_2022_PROGRAM_ID,
    ),
    // 4. Write the name, ticker and URI.
    createInitializeInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mintAddress,
      updateAuthority: owner.publicKey,
      mint: mintAddress,
      mintAuthority: owner.publicKey,
      name: tokenConfig.name,
      symbol: tokenConfig.symbol,
      uri: tokenConfig.uri,
    }),
    // 5. Create the owner's token account and mint the entire supply into it.
    createAssociatedTokenAccountInstruction(
      owner.publicKey,
      ownerTokenAccount,
      owner.publicKey,
      mintAddress,
      TOKEN_2022_PROGRAM_ID,
    ),
    createMintToInstruction(
      mintAddress,
      ownerTokenAccount,
      owner.publicKey,
      totalSupplyInBaseUnits,
      [],
      TOKEN_2022_PROGRAM_ID,
    ),
    // 6. Revoke the mint authority: the supply is now fixed forever.
    createSetAuthorityInstruction(
      mintAddress,
      owner.publicKey,
      AuthorityType.MintTokens,
      null,
      [],
      TOKEN_2022_PROGRAM_ID,
    ),
    // 7. Revoke the metadata update authority: name and ticker are final.
    createUpdateAuthorityInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mintAddress,
      oldAuthority: owner.publicKey,
      newAuthority: null,
    }),
  );

  const transactionSignature = await sendAndConfirmTransaction(
    connection,
    transaction,
    [owner, mintKeypair],
  );

  return { mintAddress, ownerTokenAccount, transactionSignature };
}

/** Command-line entry point: deploys the configured token and records it. */
async function main(): Promise<void> {
  const existingRecord = readDeploymentRecord();
  if (existingRecord) {
    throw new Error(
      `A token is already recorded (${existingRecord.mintAddress}). ` +
        "Delete deployment/deployed.json if you really want to deploy another.",
    );
  }

  const { connection, cluster } = connectToCluster();
  const owner = loadOwnerKeypair();

  console.log(`Network: ${cluster}`);
  console.log(`Owner:   ${owner.publicKey.toBase58()}`);
  console.log(`Creating ${TOKEN_CONFIG.name} (${TOKEN_CONFIG.symbol})...`);

  const created = await createFixedSupplyToken(connection, owner, TOKEN_CONFIG);

  writeDeploymentRecord({
    network: cluster,
    mintAddress: created.mintAddress.toBase58(),
    ownerAddress: owner.publicKey.toBase58(),
    ownerTokenAccount: created.ownerTokenAccount.toBase58(),
    creationTransaction: created.transactionSignature,
    deployedAt: new Date().toISOString(),
  });

  console.log(`Mint address: ${created.mintAddress.toBase58()}`);
  console.log(`Transaction:  ${created.transactionSignature}`);
  console.log("Recorded in deployment/deployed.json");
}

// Run main() only when this file is executed directly, not when imported.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runScript(main);
}
