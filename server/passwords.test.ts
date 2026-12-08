import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./passwords";

describe("MASIS password hashing", () => {
  it("stores a salted scrypt digest and verifies only the matching password", async () => {
    const password = "MASIS-secure-passphrase-2026";
    const encoded = await hashPassword(password);
    expect(encoded).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(encoded).not.toContain(password);
    expect(await verifyPassword(password, encoded)).toBe(true);
    expect(await verifyPassword("different-password", encoded)).toBe(false);
  });

  it("fails closed on malformed or unsupported hashes", async () => {
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
    expect(await verifyPassword("anything", "scrypt$1$1$1$AA$AA")).toBe(false);
  });
});
