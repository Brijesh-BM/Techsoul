import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { generateToken } from "@/lib/crypto";
import { checkUpload, cleanFileName, FILE_MAX_BYTES, type FileGroup } from "./validation";
import { putObject } from "./storage";
import { scanForMalware } from "./scan";

export type ReceivedUpload = {
  form: FormData;
  name: string;
  bytes: Uint8Array;
  extension: string;
  mimeType: string;
  group: FileGroup;
  mayExecuteCode: boolean;
};

/**
 * Reads and validates one multipart upload (Blueprint E.9): same-origin only, size checked
 * before reading, allowlist + content check, then a malware scan. Returns an error message
 * and HTTP status, or the validated file.
 */
export async function receiveUpload(request: NextRequest): Promise<{ error: string; status: number } | ReceivedUpload> {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return { error: "Invalid origin.", status: 403 };
  const length = Number(request.headers.get("content-length"));
  if (!length) return { error: "Missing content length.", status: 411 };
  if (length > FILE_MAX_BYTES + 1024 * 1024) return { error: "Files can be at most 25 MB. Share larger files as a link.", status: 413 };

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return { error: "Could not read the upload.", status: 400 };
  }
  const file = form.get("file");
  if (!(file instanceof File)) return { error: "Choose a file to upload.", status: 400 };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = cleanFileName(file.name);
  const check = checkUpload(name, bytes);
  if (!check.ok) return { error: check.error, status: 400 };
  const scan = await scanForMalware(bytes);
  if (scan === "UNAVAILABLE") return { error: "Uploads are unavailable because no malware scanner is configured. Share the file as a link.", status: 503 };
  if (scan === "FLAGGED") return { error: "This file was flagged by the malware scanner and can't be uploaded.", status: 400 };
  return { form, name, bytes, extension: check.extension, mimeType: check.mimeType, group: check.group, mayExecuteCode: check.mayExecuteCode };
}

/** Stores validated bytes under a random key. Returns what a FileObject row needs. */
export async function storeUpload(prefix: string, upload: ReceivedUpload) {
  const key = `${prefix}/${generateToken(24)}`;
  await putObject(key, upload.bytes, upload.mimeType);
  return {
    key,
    originalName: upload.name,
    extension: upload.extension,
    mimeType: upload.mimeType,
    size: upload.bytes.length,
    sha256: createHash("sha256").update(upload.bytes).digest("hex"),
  };
}
