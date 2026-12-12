import { describe, expect, it } from "vitest";
import { cleanTechnologyName, REASONS_FOR } from "./rules";

describe("technology suggestions", () => {
  it.each(["Bun", "C++", "C#", ".NET", "Node.js", "Arduino Uno R4", "Apache Kafka"])("accepts %j", (n) => expect(cleanTechnologyName(n)).toBe(n));
  it.each(["", " ", "<script>", "x".repeat(41), "rm -rf /;", "@@@"])("rejects %j", (n) => expect(cleanTechnologyName(n)).toBeNull());
  it("normalizes spaces", () => expect(cleanTechnologyName("  Apache   Kafka ")).toBe("Apache Kafka"));
});

describe("report reasons (Blueprint D.12)", () => {
  it("offers security and file reasons on problems, AI disclosure on solutions", () => {
    expect(REASONS_FOR.PROBLEM).toContain("UNAUTHORIZED_SECURITY");
    expect(REASONS_FOR.SOLUTION).toContain("UNDISCLOSED_AI");
    expect(REASONS_FOR.SOLUTION).toContain("MALICIOUS_FILE");
  });
});
