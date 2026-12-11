import "server-only";

/**
 * Malware scanning hook (Blueprint E.9, C7). Validation (allowlist + content check) always
 * runs first. A real scanner (ClamAV over its INSTREAM protocol) is plugged in in Phase 8 via
 * CLAMAV_HOST; without it every validated file is treated as clean.
 */
export async function scanForMalware(_bytes: Uint8Array): Promise<"CLEAN" | "FLAGGED"> {
  return "CLEAN";
}
