import "server-only";
import { hash, verify } from "@node-rs/argon2";

/**
 * Argon2id with OWASP's recommended minimum parameters
 * (19 MiB memory, 2 iterations, 1 degree of parallelism).
 */
const ARGON2_OPTIONS = {
  algorithm: 2, // Argon2id
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

// A real hash of a random value, verified when the email is unknown so that
// "no such user" and "wrong password" take the same time (no account enumeration by timing).
let dummyHash: Promise<string> | null = null;
export async function verifyAgainstDummy(password: string): Promise<false> {
  dummyHash ??= hashPassword("techsoul-timing-equalizer-" + Math.random());
  await verifyPassword(await dummyHash, password);
  return false;
}
