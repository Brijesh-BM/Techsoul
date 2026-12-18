import "server-only";
import { Socket } from "node:net";
import { env } from "@/lib/env";
import { unscannedResult, type ScanResult } from "./validation";

const CHUNK = 64 * 1024;
const TIMEOUT_MS = 30_000;


/**
 * Malware scanning (Blueprint E.9, C7). Validation (allowlist + content check) always runs first.
 * With CLAMAV_HOST set ("host:port"), every upload is streamed to the ClamAV daemon using its
 * INSTREAM protocol; a positive result refuses the upload. If the scanner is configured but
 * unreachable, uploads fail closed. Without CLAMAV_HOST, production refuses uploads unless
 * ALLOW_UNSCANNED_UPLOADS=true says so on purpose; development accepts validated files.
 */
export async function scanForMalware(bytes: Uint8Array): Promise<ScanResult> {
  if (!env.CLAMAV_HOST) return unscannedResult(env.NODE_ENV, env.ALLOW_UNSCANNED_UPLOADS);
  const [host, portText] = env.CLAMAV_HOST.split(":");
  const reply = await clamdInstream(host, Number(portText) || 3310, bytes);
  if (/\bOK\b/.test(reply) && !/FOUND/.test(reply)) return "CLEAN";
  if (/FOUND/.test(reply)) return "FLAGGED";
  throw new Error(`Unexpected ClamAV reply: ${reply.slice(0, 200)}`);
}

/** clamd INSTREAM: "zINSTREAM\0", then <u32 length><chunk>…, then a zero length. */
function clamdInstream(host: string, port: number, bytes: Uint8Array): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const chunks: Buffer[] = [];
    socket.setTimeout(TIMEOUT_MS, () => socket.destroy(new Error("ClamAV timed out")));
    socket.once("error", reject);
    socket.on("data", (d) => chunks.push(d));
    socket.once("close", () => resolve(Buffer.concat(chunks).toString("utf8").replace(/\0/g, "").trim()));
    socket.connect(port, host, () => {
      socket.write("zINSTREAM\0");
      for (let i = 0; i < bytes.length; i += CHUNK) {
        const part = bytes.subarray(i, i + CHUNK);
        const size = Buffer.alloc(4);
        size.writeUInt32BE(part.length);
        socket.write(size);
        socket.write(part);
      }
      socket.end(Buffer.alloc(4)); // zero-length chunk ends the stream
    });
  });
}
