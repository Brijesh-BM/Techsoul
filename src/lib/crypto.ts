import { createHash, randomBytes } from "node:crypto";

/** Cryptographically random, URL-safe token (default 32 bytes = 256 bits). */
export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** SHA-256 hex digest. Tokens are stored hashed so a database leak doesn't expose usable tokens. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
