/** Unit tests for amount conversion. They need no network. */

import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTokenAmount, parseTokenAmount } from "../src/amounts.js";

test("parses whole and fractional amounts into base units", () => {
  assert.equal(parseTokenAmount("1", 9), 1_000_000_000n);
  assert.equal(parseTokenAmount("0.5", 9), 500_000_000n);
  assert.equal(parseTokenAmount("42000000", 9), 42_000_000_000_000_000n);
  assert.equal(parseTokenAmount("0.000000001", 9), 1n);
});

test("rejects malformed, negative, zero and over-precise amounts", () => {
  for (const invalid of ["", "abc", "-1", "1e3", "1.", ".5", "0", "0.0000000001"]) {
    assert.throws(() => parseTokenAmount(invalid, 9), `should reject "${invalid}"`);
  }
});

test("formats base units back into readable amounts", () => {
  assert.equal(formatTokenAmount(1_000_000_000n, 9), "1");
  assert.equal(formatTokenAmount(1_500_000_000n, 9), "1.5");
  assert.equal(formatTokenAmount(1n, 9), "0.000000001");
  assert.equal(formatTokenAmount(0n, 9), "0");
});
