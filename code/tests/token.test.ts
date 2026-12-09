/**
 * Tests on a local chain. Start one first:  solana-test-validator --reset
 *
 * They create a real token there, then try to break each security promise
 * (mint more, freeze, rename) and expect the chain to refuse.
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
  PublicKey,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { BASE_UNITS_PER_TOKEN, TOKEN } from "../src/config.js";
import {
  checkToken,
  createToken,
  fromBaseUnits,
  getBalance,
  toBaseUnits,
  tokenAccountOf,
  transferTokens,
} from "../src/token.js";

const connection = new Connection("http://127.0.0.1:8899", "confirmed");
const owner = Keypair.generate();
const totalSupply = TOKEN.supply * BASE_UNITS_PER_TOKEN;

let mint: PublicKey;
let ownerTokenAccount: PublicKey;

/** Sends one instruction signed by the owner. Used to attempt forbidden actions. */
function sendAsOwner(instruction: TransactionInstruction) {
  return sendAndConfirmTransaction(connection, new Transaction().add(instruction), [owner]);
}

before(async () => {
  // Give a throwaway owner some test SOL, then create the token once.
  const airdrop = await connection.requestAirdrop(owner.publicKey, LAMPORTS_PER_SOL);
  await connection.confirmTransaction({
    signature: airdrop,
    ...(await connection.getLatestBlockhash()),
  });

  ({ mint } = await createToken(connection, owner));
  ownerTokenAccount = tokenAccountOf(mint, owner.publicKey);
});

test("the new token keeps every security promise", async () => {
  const checks = await checkToken(connection, mint);
  const broken = Object.keys(checks).filter((promise) => !checks[promise]);
  assert.deepEqual(broken, []);
});

test("the owner holds the entire supply", async () => {
  assert.equal(await getBalance(connection, mint, owner.publicKey), totalSupply);
});

test("minting more is refused, even for the owner", async () => {
  await assert.rejects(
    sendAsOwner(
      createMintToInstruction(mint, ownerTokenAccount, owner.publicKey, 1n, [], TOKEN_2022_PROGRAM_ID),
    ),
  );
});

test("freezing an account is refused, even for the owner", async () => {
  await assert.rejects(
    sendAsOwner(
      createFreezeAccountInstruction(ownerTokenAccount, mint, owner.publicKey, [], TOKEN_2022_PROGRAM_ID),
    ),
  );
});

test("renaming the token is refused, even for the owner", async () => {
  await assert.rejects(
    sendAsOwner(
      createUpdateFieldInstruction({
        programId: TOKEN_2022_PROGRAM_ID,
        metadata: mint,
        updateAuthority: owner.publicKey,
        field: "name",
        value: "Renamed42",
      }),
    ),
  );
});

test("a transfer moves exactly the requested amount", async () => {
  const recipient = Keypair.generate().publicKey;
  const amount = toBaseUnits("5");

  await transferTokens(connection, owner, mint, recipient, amount);

  assert.equal(await getBalance(connection, mint, recipient), amount);
  assert.equal(await getBalance(connection, mint, owner.publicKey), totalSupply - amount);
});

test("amounts convert to base units and back without rounding", () => {
  assert.equal(toBaseUnits("1.5"), 1_500_000_000n);
  assert.equal(toBaseUnits("0.000000001"), 1n);
  assert.equal(fromBaseUnits(1_500_000_000n), "1.5");
  assert.equal(fromBaseUnits(totalSupply), "42000000");

  for (const invalid of ["", "abc", "-1", "1e3", "1.", ".5", "0.0000000001"]) {
    assert.throws(() => toBaseUnits(invalid), `should reject "${invalid}"`);
  }
});
