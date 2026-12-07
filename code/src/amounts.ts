/**
 * Conversion between human-readable token amounts ("1.5") and the integer
 * base units stored on-chain (1500000000 with 9 decimals).
 *
 * Only integers (bigint) are used. Floating point numbers are avoided on
 * purpose: they round, and a rounded amount of money is a bug.
 */

/** Converts a decimal string such as "1.5" into base units. */
export function parseTokenAmount(text: string, decimals: number): bigint {
  const trimmed = text.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Invalid amount "${text}". Use digits, e.g. 10 or 0.5.`);
  }

  const [wholePart = "0", fractionPart = ""] = trimmed.split(".");
  if (fractionPart.length > decimals) {
    throw new Error(
      `Amount "${text}" has more than ${decimals} decimal places.`,
    );
  }

  const baseUnits = BigInt(wholePart + fractionPart.padEnd(decimals, "0"));
  if (baseUnits === 0n) {
    throw new Error("Amount must be greater than zero.");
  }
  return baseUnits;
}

/** Converts base units back into a decimal string, without trailing zeros. */
export function formatTokenAmount(baseUnits: bigint, decimals: number): string {
  const digits = baseUnits.toString().padStart(decimals + 1, "0");
  const wholePart = digits.slice(0, digits.length - decimals);
  const fractionPart = digits.slice(digits.length - decimals).replace(/0+$/, "");
  return fractionPart ? `${wholePart}.${fractionPart}` : wholePart;
}
