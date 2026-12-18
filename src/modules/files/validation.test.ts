import { describe, expect, it } from "vitest";
import { checkUpload, cleanFileName, fileExtension , unscannedResult } from "./validation";

const text = (s: string) => new TextEncoder().encode(s);
const bytes = (...b: number[]) => Uint8Array.from(b);

describe("fileExtension", () => {
  it.each([
    ["serial.LOG", "log"],
    ["data.tar.gz", "tar.gz"],
    ["Dockerfile", "dockerfile"],
    ["C:\\fakepath\\model.onnx", "onnx"],
    [".env", ""],
    ["noext", ""],
  ])("%s → %s", (name, ext) => expect(fileExtension(name)).toBe(ext));
});

describe("checkUpload (Blueprint E.9 allowlist)", () => {
  it("accepts text, code and notebooks whose content is text", () => {
    expect(checkUpload("serial.log", text("E (123) boot: failed\n")).ok).toBe(true);
    expect(checkUpload("main.py", text("print('hi')\n")).ok).toBe(true);
    expect(checkUpload("train.ipynb", text('{"cells": []}')).ok).toBe(true);
    expect(checkUpload("unicode.md", text("Grüße — 温度 ✓")).ok).toBe(true);
  });

  it("accepts binary formats when their magic bytes match", () => {
    expect(checkUpload("shot.png", bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1)).ok).toBe(true);
    expect(checkUpload("spec.pdf", text("%PDF-1.7\n...")).ok).toBe(true);
    expect(checkUpload("repo.zip", bytes(0x50, 0x4b, 0x03, 0x04, 0)).ok).toBe(true);
    expect(checkUpload("data.tar.gz", bytes(0x1f, 0x8b, 8, 0)).ok).toBe(true);
  });

  it("flags pickle-based model files as able to run code when loaded", () => {
    const result = checkUpload("model.pkl", bytes(0x80, 0x04, 0x95));
    expect(result).toMatchObject({ ok: true, mayExecuteCode: true });
    expect(checkUpload("model.onnx", bytes(0x08, 0x07, 0x12, 0x00))).toMatchObject({ ok: true, mayExecuteCode: false });
  });

  it("refuses executables, even when renamed", () => {
    expect(checkUpload("setup.exe", bytes(0x4d, 0x5a, 0x90, 0)).ok).toBe(false);
    expect(checkUpload("photo.png", bytes(0x4d, 0x5a, 0x90, 0)).ok).toBe(false);
    expect(checkUpload("notes.txt", bytes(0x7f, 0x45, 0x4c, 0x46, 2, 1)).ok).toBe(false);
    expect(checkUpload("run.bat", text("@echo off")).ok).toBe(false);
    expect(checkUpload("tool.ps1", text("Write-Host hi")).ok).toBe(false);
    expect(checkUpload("app.jar", bytes(0x50, 0x4b, 0x03, 0x04)).ok).toBe(false);
  });

  it("refuses content that does not match the extension", () => {
    expect(checkUpload("shot.png", text("<html>not an image</html>")).ok).toBe(false);
    expect(checkUpload("notes.txt", bytes(0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0)).ok).toBe(false);
    expect(checkUpload("broken.json", text("not json")).ok).toBe(false);
  });

  it("accepts plain SVG but refuses SVG with scripts or event handlers", () => {
    expect(checkUpload("d.svg", text('<svg xmlns="http://www.w3.org/2000/svg"><rect width="1"/></svg>')).ok).toBe(true);
    expect(checkUpload("x.svg", text("<svg><script>alert(1)</script></svg>")).ok).toBe(false);
    expect(checkUpload("y.svg", text('<svg onload="alert(1)"></svg>')).ok).toBe(false);
    expect(checkUpload("z.svg", text('<svg><a href="javascript:alert(1)">x</a></svg>')).ok).toBe(false);
  });

  it("refuses empty files and files without an extension", () => {
    expect(checkUpload("a.txt", new Uint8Array()).ok).toBe(false);
    expect(checkUpload(".env", text("SECRET=1")).ok).toBe(false);
  });
});

describe("cleanFileName", () => {
  it("strips paths and unsafe characters", () => {
    expect(cleanFileName("../../etc/passwd")).toBe("passwd");
    expect(cleanFileName('C:\\x\\bad<name>|"?.log')).toBe("badname.log");
    expect(cleanFileName("")).toBe("file");
  });
});

describe("uploads without a malware scanner", () => {
  it("are refused in production unless explicitly allowed", () => {
    expect(unscannedResult("production", false)).toBe("UNAVAILABLE");
    expect(unscannedResult("production", true)).toBe("CLEAN");
    expect(unscannedResult("development", false)).toBe("CLEAN");
  });
});
