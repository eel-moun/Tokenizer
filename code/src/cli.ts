/**
 * Command line for the token, always on devnet.
 *
 *   npm run create-token                  create the token (once)
 *   npm run verify                        check every security promise
 *   npm run balance  -- [wallet]          show a balance (the owner's by default)
 *   npm run transfer -- <wallet> <amount> send tokens from the owner
 */

import { PublicKey } from "@solana/web3.js";
import fs from "node:fs";
import {
  DEPLOYMENT_FILE,
  TOKEN,
  connectToDevnet,
  loadMintAddress,
  loadOwner,
} from "./config.js";
import {
  checkToken,
  createToken,
  fromBaseUnits,
  getBalance,
  toBaseUnits,
  transferTokens,
} from "./token.js";

const [command, ...args] = process.argv.slice(2);
const connection = connectToDevnet();

switch (command) {
  case "create": {
    if (fs.existsSync(DEPLOYMENT_FILE)) {
      throw new Error("Already deployed: see deployment/deployed.json");
    }
    const { mint, signature } = await createToken(connection, loadOwner());
    const deployment = {
      network: "devnet",
      mintAddress: mint.toBase58(),
      creationTransaction: signature,
    };
    fs.writeFileSync(DEPLOYMENT_FILE, JSON.stringify(deployment, null, 2) + "\n");
    console.log(`Created ${TOKEN.name} at ${mint.toBase58()}`);
    break;
  }

  case "verify": {
    const checks = await checkToken(connection, loadMintAddress());
    for (const [promise, holds] of Object.entries(checks)) {
      console.log(`[${holds ? "PASS" : "FAIL"}] ${promise}`);
      if (!holds) process.exitCode = 1;
    }
    break;
  }

  case "balance": {
    const wallet = args[0] ? new PublicKey(args[0]) : loadOwner().publicKey;
    const balance = await getBalance(connection, loadMintAddress(), wallet);
    console.log(`${wallet.toBase58()}: ${fromBaseUnits(balance)} ${TOKEN.symbol}`);
    break;
  }

  case "transfer": {
    const [recipient, amount] = args;
    if (!recipient || !amount) {
      throw new Error("Usage: npm run transfer -- <wallet> <amount>");
    }
    const signature = await transferTokens(
      connection,
      loadOwner(),
      loadMintAddress(),
      new PublicKey(recipient),
      toBaseUnits(amount),
    );
    console.log(`Sent ${amount} ${TOKEN.symbol}. Transaction: ${signature}`);
    break;
  }

  default:
    throw new Error("Unknown command. Use create, verify, balance or transfer.");
}
