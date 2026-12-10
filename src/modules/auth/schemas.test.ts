import { describe, expect, it } from "vitest";
import { changePasswordSchema, emailSchema, passwordSchema, signupSchema, usernameSchema } from "./schemas";

const validSignup = {
  displayName: "Asha Rao",
  username: "asha_rao",
  email: "Asha@Example.com ",
  password: "correct horse battery",
  ageConfirmed: "on",
  termsAccepted: "on",
};

describe("signup validation", () => {
  it("accepts a valid signup and normalizes the email", () => {
    const result = signupSchema.safeParse(validSignup);
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("asha@example.com");
  });

  it("requires the 18+ confirmation and terms acceptance (Blueprint B.13, C12)", () => {
    const result = signupSchema.safeParse({ ...validSignup, ageConfirmed: null, termsAccepted: undefined });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((i) => i.path[0]);
    expect(paths).toContain("ageConfirmed");
    expect(paths).toContain("termsAccepted");
  });

  it("rejects passwords that contain the email name", () => {
    const result = signupSchema.safeParse({ ...validSignup, password: "asha-secret-2026" });
    expect(result.success).toBe(false);
  });
});

describe("username rules", () => {
  it.each(["ab", "1abc", "has space", "a".repeat(31), "admin", "Settings", "a__b", "dot.name"])(
    "rejects %j",
    (value) => expect(usernameSchema.safeParse(value).success).toBe(false),
  );
  it.each(["abc", "Asha_Rao", "dev-42", "x".repeat(30)])("accepts %j", (value) =>
    expect(usernameSchema.safeParse(value).success).toBe(true),
  );
});

describe("password rules", () => {
  it("requires at least 10 characters and rejects common passwords", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("Password123").success).toBe(false);
    expect(passwordSchema.safeParse("a long passphrase").success).toBe(true);
  });

  it("requires a new password different from the current one, and matching confirmation", () => {
    const same = changePasswordSchema.safeParse({
      currentPassword: "a long passphrase",
      newPassword: "a long passphrase",
      confirmPassword: "a long passphrase",
    });
    expect(same.success).toBe(false);
    const mismatch = changePasswordSchema.safeParse({
      currentPassword: "old passphrase 1",
      newPassword: "new passphrase 22",
      confirmPassword: "new passphrase 23",
    });
    expect(mismatch.success).toBe(false);
  });
});

describe("email", () => {
  it("rejects invalid addresses", () => {
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });
});
