import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processAvatar, sniffImageType } from "./images";

describe("sniffImageType", () => {
  it("detects PNG, JPEG and WebP by magic bytes", () => {
    expect(sniffImageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(
      sniffImageType(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])),
    ).toBe("webp");
  });

  it("rejects everything else, including SVG and executables renamed as images", () => {
    expect(sniffImageType(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(sniffImageType(Uint8Array.from([0x4d, 0x5a, 0x90, 0x00]))).toBeNull(); // "MZ" = Windows .exe
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe("processAvatar", () => {
  it("outputs a 256×256 WebP and strips metadata such as EXIF", async () => {
    const input = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#527d5b" } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Copyright: "secret-owner", Artist: "gps-test" } } })
      .toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();

    const output = await processAvatar(new Uint8Array(input));
    const meta = await sharp(output).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(256);
    expect(meta.height).toBe(256);
    expect(meta.exif).toBeUndefined();
  });

  it("throws on corrupt input", async () => {
    await expect(processAvatar(Uint8Array.from([0xff, 0xd8, 0xff, 0x00, 0x01]))).rejects.toThrow();
  });
});
