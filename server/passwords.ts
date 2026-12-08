import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const COST = 16_384;
const BLOCK_SIZE = 8;
const PARALLELISM = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 64 * 1024 * 1024;

function deriveKey(
  password: string,
  salt: Buffer,
  length: number,
  N: number,
  r: number,
  p: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      length,
      { N, r, p, maxmem: MAX_MEMORY },
      (error, key) => {
        if (error) reject(error);
        else resolve(key as Buffer);
      }
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await deriveKey(
    password,
    salt,
    KEY_LENGTH,
    COST,
    BLOCK_SIZE,
    PARALLELISM
  );
  return `scrypt$${COST}$${BLOCK_SIZE}$${PARALLELISM}$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export async function verifyPassword(
  password: string,
  encoded: string
): Promise<boolean> {
  const [scheme, cost, blockSize, parallelism, saltValue, hashValue, extra] =
    encoded.split("$");
  if (scheme !== "scrypt" || extra !== undefined || !saltValue || !hashValue)
    return false;
  const N = Number(cost);
  const r = Number(blockSize);
  const p = Number(parallelism);
  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(hashValue, "base64url");
  if (
    N !== COST ||
    r !== BLOCK_SIZE ||
    p !== PARALLELISM ||
    salt.length !== 16 ||
    expected.length !== KEY_LENGTH
  )
    return false;
  const actual = await deriveKey(password, salt, expected.length, N, r, p);
  return timingSafeEqual(actual, expected);
}
