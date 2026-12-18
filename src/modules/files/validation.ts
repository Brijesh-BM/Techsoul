/**
 * Upload allowlist (Blueprint E.9): a file is accepted only if its extension is on the list
 * AND its content matches that type. Executables are refused even when renamed.
 * Pure module (no I/O) so it can be unit-tested.
 */

export const FILE_MAX_BYTES = 25 * 1024 * 1024; // per file
export const PROBLEM_RESOURCES_MAX_BYTES = 100 * 1024 * 1024; // per problem

type Check = (b: Uint8Array) => boolean;

const startsWith = (b: Uint8Array, sig: number[], offset = 0) => sig.every((v, i) => b[offset + i] === v);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

/** Valid UTF-8 text without NUL bytes (checked on the first 64 KB). */
const isText: Check = (b) => {
  const sample = b.subarray(0, 65_536);
  if (sample.includes(0)) return false;
  try {
    // A multi-byte character may be cut at the sample boundary; tolerate that only there.
    new TextDecoder("utf-8", { fatal: true }).decode(sample.length < b.length ? trimPartialUtf8(sample) : sample);
    return true;
  } catch {
    return false;
  }
};

function trimPartialUtf8(b: Uint8Array): Uint8Array {
  const end = b.length;
  for (let i = 1; i <= 3 && end - i >= 0; i++) {
    const byte = b[end - i];
    if ((byte & 0xc0) === 0xc0) return b.subarray(0, end - i); // lead byte of a cut sequence
    if ((byte & 0xc0) !== 0x80) break;
  }
  return b;
}

const isPdf: Check = (b) => startsWith(b, ascii("%PDF-"));
const isPng: Check = (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const isJpeg: Check = (b) => startsWith(b, [0xff, 0xd8, 0xff]);
const isGif: Check = (b) => startsWith(b, ascii("GIF87a")) || startsWith(b, ascii("GIF89a"));
const isWebp: Check = (b) => startsWith(b, ascii("RIFF")) && startsWith(b, ascii("WEBP"), 8);
const isWav: Check = (b) => startsWith(b, ascii("RIFF")) && startsWith(b, ascii("WAVE"), 8);
const isMp4: Check = (b) => startsWith(b, ascii("ftyp"), 4);
const isWebm: Check = (b) => startsWith(b, [0x1a, 0x45, 0xdf, 0xa3]);
const isMp3: Check = (b) => startsWith(b, ascii("ID3")) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
const isOgg: Check = (b) => startsWith(b, ascii("OggS"));
const isZip: Check = (b) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]) || startsWith(b, [0x50, 0x4b, 0x05, 0x06]);
const isGzip: Check = (b) => startsWith(b, [0x1f, 0x8b]);
const isHdf5: Check = (b) => startsWith(b, [0x89, 0x48, 0x44, 0x46, 0x0d, 0x0a, 0x1a, 0x0a]);
const isPickle: Check = (b) => b[0] === 0x80 && b[1] >= 2 && b[1] <= 5;
/** safetensors: 8-byte little-endian header length, then a JSON object. */
const isSafetensors: Check = (b) => b.length > 9 && b[8] === 0x7b;
/** ONNX is a protobuf without a magic number; accept non-text binary content. */
const isBinary: Check = (b) => b.length > 0 && !isText(b);
const isJsonText: Check = (b) => isText(b) && /^\s*[[{]/.test(new TextDecoder().decode(b.subarray(0, 64)));

/** SVG is accepted only when it has no scripting at all (E.9: SVG must be safe). */
const isSafeSvg: Check = (b) => {
  if (!isText(b)) return false;
  const text = new TextDecoder().decode(b);
  if (!/<svg[\s>]/i.test(text)) return false;
  return !/<script|<foreignObject|\son[a-z]+\s*=|javascript:|<iframe|<embed|<object|xlink:href\s*=\s*["']\s*(?!#)/i.test(text);
};

const TEXT_EXTENSIONS = [
  // text and data
  "txt", "md", "log", "csv", "tsv", "json", "jsonl", "yaml", "yml", "xml", "toml", "ini", "cfg", "conf", "properties",
  // source code
  "py", "ipynb", "js", "mjs", "cjs", "ts", "tsx", "jsx", "java", "kt", "kts", "scala", "c", "h", "cpp", "cc", "hpp", "cs",
  "go", "rs", "rb", "php", "swift", "m", "r", "jl", "lua", "dart", "sql", "sh", "bash", "zsh", "html", "css", "scss",
  "vue", "svelte", "ino", "v", "sv", "vhd", "vhdl", "tf", "hcl", "proto", "graphql", "gradle", "dockerfile", "makefile",
  "cmake", "patch", "diff",
] as const;

type Rule = { check: Check; mime: string; group: FileGroup };
export type FileGroup = "text" | "code" | "document" | "image" | "video" | "audio" | "archive" | "model";

const CODE_TEXT = new Set<string>(["txt", "md", "log", "csv", "tsv", "json", "jsonl", "yaml", "yml", "xml", "toml", "ini", "cfg", "conf", "properties"]);

const RULES: Record<string, Rule> = {
  ...Object.fromEntries(
    TEXT_EXTENSIONS.map((ext) => [
      ext,
      {
        check: ext === "ipynb" || ext === "json" ? isJsonText : isText,
        mime: "text/plain; charset=utf-8",
        group: CODE_TEXT.has(ext) ? "text" : "code",
      } satisfies Rule,
    ]),
  ),
  pdf: { check: isPdf, mime: "application/pdf", group: "document" },
  png: { check: isPng, mime: "image/png", group: "image" },
  jpg: { check: isJpeg, mime: "image/jpeg", group: "image" },
  jpeg: { check: isJpeg, mime: "image/jpeg", group: "image" },
  gif: { check: isGif, mime: "image/gif", group: "image" },
  webp: { check: isWebp, mime: "image/webp", group: "image" },
  svg: { check: isSafeSvg, mime: "image/svg+xml", group: "image" },
  mp4: { check: isMp4, mime: "video/mp4", group: "video" },
  mov: { check: isMp4, mime: "video/quicktime", group: "video" },
  webm: { check: isWebm, mime: "video/webm", group: "video" },
  mp3: { check: isMp3, mime: "audio/mpeg", group: "audio" },
  wav: { check: isWav, mime: "audio/wav", group: "audio" },
  ogg: { check: isOgg, mime: "audio/ogg", group: "audio" },
  zip: { check: isZip, mime: "application/zip", group: "archive" },
  "tar.gz": { check: isGzip, mime: "application/gzip", group: "archive" },
  tgz: { check: isGzip, mime: "application/gzip", group: "archive" },
  gz: { check: isGzip, mime: "application/gzip", group: "archive" },
  onnx: { check: isBinary, mime: "application/octet-stream", group: "model" },
  h5: { check: isHdf5, mime: "application/x-hdf5", group: "model" },
  safetensors: { check: isSafetensors, mime: "application/octet-stream", group: "model" },
  pt: { check: (b) => isZip(b) || isPickle(b), mime: "application/octet-stream", group: "model" },
  pth: { check: (b) => isZip(b) || isPickle(b), mime: "application/octet-stream", group: "model" },
  pkl: { check: isPickle, mime: "application/octet-stream", group: "model" },
};

/** Extensions whose files can run code when loaded (E.9 warning). */
const CODE_ON_LOAD = new Set(["pkl", "pt", "pth"]);

/** Native executables and installers, refused whatever the extension says. */
function looksExecutable(b: Uint8Array): boolean {
  return (
    startsWith(b, ascii("MZ")) || // Windows PE (.exe, .dll, .scr…)
    startsWith(b, [0x7f, 0x45, 0x4c, 0x46]) || // ELF
    startsWith(b, [0xfe, 0xed, 0xfa, 0xce]) ||
    startsWith(b, [0xfe, 0xed, 0xfa, 0xcf]) ||
    startsWith(b, [0xce, 0xfa, 0xed, 0xfe]) ||
    startsWith(b, [0xcf, 0xfa, 0xed, 0xfe]) || // Mach-O
    startsWith(b, [0xca, 0xfe, 0xba, 0xbe]) || // Mach-O universal / Java class
    startsWith(b, [0xd0, 0xcf, 0x11, 0xe0]) // MSI / legacy Office (macros)
  );
}

/** Lowercase extension, handling ".tar.gz" and extension-less names like "Dockerfile". */
export function fileExtension(name: string): string {
  const base = name.split(/[\\/]/).pop()!.toLowerCase();
  if (base.endsWith(".tar.gz")) return "tar.gz";
  if (base === "dockerfile" || base === "makefile") return base;
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot + 1) : "";
}

/** Display-safe file name: no path, no control characters, bounded length. */
export function cleanFileName(name: string): string {
  const base = (name.split(/[\\/]/).pop() ?? "").replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "").trim();
  if (!base) return "file";
  if (base.length <= 150) return base;
  const ext = fileExtension(base);
  return `${base.slice(0, 140 - ext.length)}….${ext}`;
}

export type FileCheck =
  | { ok: true; extension: string; mimeType: string; group: FileGroup; mayExecuteCode: boolean }
  | { ok: false; error: string };

export function checkUpload(name: string, bytes: Uint8Array): FileCheck {
  const extension = fileExtension(name);
  if (bytes.length === 0) return { ok: false, error: "The file is empty." };
  if (bytes.length > FILE_MAX_BYTES) return { ok: false, error: "Files can be at most 25 MB. Share larger files as a link." };
  if (looksExecutable(bytes)) return { ok: false, error: "Executable files and installers can't be uploaded." };
  const rule = RULES[extension];
  if (!rule) {
    return { ok: false, error: extension ? `.${extension} files aren't allowed. Use a common document, code, image, archive or model format.` : "Files need an extension, e.g. .log or .zip." };
  }
  if (!rule.check(bytes)) {
    return {
      ok: false,
      error: extension === "svg" ? "This SVG contains scripts or external references and can't be uploaded." : `This file's content doesn't match a .${extension} file.`,
    };
  }
  return { ok: true, extension, mimeType: rule.mime, group: rule.group, mayExecuteCode: CODE_ON_LOAD.has(extension) };
}

export function mayExecuteCode(extension: string): boolean {
  return CODE_ON_LOAD.has(extension);
}

/** For the file input's `accept` attribute (a hint; the server decides). */
export const ACCEPT_ATTRIBUTE = Object.keys(RULES)
  .filter((e) => e !== "dockerfile" && e !== "makefile" && e !== "tar.gz")
  .map((e) => `.${e}`)
  .concat(".tar.gz")
  .join(",");

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type ScanResult = "CLEAN" | "FLAGGED" | "UNAVAILABLE";

/** What happens to a file when no malware scanner is configured: production refuses it. */
export function unscannedResult(nodeEnv: string, allowUnscanned: boolean): ScanResult {
  return nodeEnv !== "production" || allowUnscanned ? "CLEAN" : "UNAVAILABLE";
}
