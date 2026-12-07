/**
 * End-to-end tests against a local validator.
 *
 * Start one first, in another terminal:  solana-test-validator --reset
 * To run against another test network instead, set TEST_RPC_URL.
 *
 * The tests create a real token on that local chain, then try to break each
 * security promise (mint more, freeze, rename) and expect the chain to refuse.
 */

import {
  TOKEN_2022_PROGRAM_ID,
  createFreezeAccountInstruction,
  createMintToInstruction,
} from "@solana/spl-token";
import { createUpdateFieldInstruction } from "@solana/spl-token-metadata";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { getTokenBalance } from "../src/balance.js";
import { TOKEN_CONFIG } from "../src/config.js";
import { createFixedSupplyToken, type CreatedToken } from "../src/create-token.js";
import { transferTokens } from "../src/transfer.js";
import { verifyToken } from "../src/verify.js";

const connection = new Connection(
  process.env.TEST_RPC_URL ?? "http://127.0.0.1:8899",
  "confirmed",
);
const owner = Keypair.generate();
const totalSupplyInBaseUnits =
  TOKEN_CONFIG.totalSupply * 10n ** BigInt(TOKEN_CONFIG.decimals);

let token: CreatedToken;

before(async () => {
  // Fund a throwaway owner with test SOL, then create the token once.
  const airdropSignature = await connection.requestAirdrop(
    owner.publicKey,
    LAMPORTS_PER_SOL,
  );
  const latestBlockhash = await connection.getLatestBlockhash();
  await connection.confirmTransaction({
    signature: airdropSignature,
    ...latestBlockhash,
  });

  token = await createFixedSupplyToken(connection, owner, TOKEN_CONFIG);
});

test("the deployed token passes every verification check", async () => {
  const checks = await verifyToken(connection, token.mintAddress, TOKEN_CONFIG);
  const failed = checks.filter((check) => !check.passed);
  assert.deepEqual(failed, []);
});

test("the owner holds the entire supply", async () => {
  const balance = await getTokenBalance(
    connection,
    token.mintAddress,
    owner.publicKey,
  );
  assert.equal(balance, totalSupplyInBaseUnits);
});

test("minting more tokens is refused, even for the owner", async () => {
  const mintMore = new Transaction().add(
    createMintToInstruction(
      token.mintAddress,
      token.ownerTokenAccount,
      owner.publicKey,
      1n,
      [],
      TOKEN_2022_PROGRAM_ID,
    ),
  );
  await assert.rejects(sendAndConfirmTransaction(connection, mintMore, [owner]));
});

test("freezing an account is refused, even for the owner", async () => {
  const freeze = new Transaction().add(
    createFreezeAccountInstruction(
      token.ownerTokenAccount,
      token.mintAddress,
      owner.publicKey,
      [],
      TOKEN_2022_PROGRAM_ID,
    ),
  );
  await assert.rejects(sendAndConfirmTransaction(connection, freeze, [owner]));
});

test("renaming the token is refused, even for the owner", async () => {
  const rename = new Transaction().add(
    createUpdateFieldInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: token.mintAddress,
      updateAuthority: owner.publicKey,
      field: "name",
      value: "Renamed42",
    }),
  );
  await assert.rejects(sendAndConfirmTransaction(connection, rename, [owner]));
});

test("a transfer moves exactly the requested amount", async () => {
  const recipient = Keypair.generate().publicKey;
  const amount = 5n * 10n ** BigInt(TOKEN_CONFIG.decimals);

  await transferTokens(
    connection,
    owner,
    token.mintAddress,
    recipient,
    amount,
    TOKEN_CONFIG.decimals,
  );

  assert.equal(
    await getTokenBalance(connection, token.mintAddress, recipient),
    amount,
  );
  assert.equal(
    await getTokenBalance(connection, token.mintAddress, owner.publicKey),
    totalSupplyInBaseUnits - amount,
  );
});

test("a token whose name lacks 42 is rejected before anything is sent", async () => {
  await assert.rejects(
    createFixedSupplyToken(connection, owner, { ...TOKEN_CONFIG, name: "Demo" }),
    /42/,
  );
});
