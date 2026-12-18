import { describe, expect, it } from "vitest";
import { contactSchema } from "./schemas";

const valid = { name: "Asha Rao", email: "Asha@Example.com ", topic: "teams", message: "We have a hard data pipeline problem to post." };

describe("contactSchema", () => {
  it("accepts a complete message and normalizes the email", () => {
    const r = contactSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.success && r.data.email).toBe("asha@example.com");
  });

  it("rejects an unknown topic", () => {
    expect(contactSchema.safeParse({ ...valid, topic: "spam" }).success).toBe(false);
  });

  it("requires a message long enough to act on", () => {
    const r = contactSchema.safeParse({ ...valid, message: "hi" });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues[0].path[0]).toBe("message");
  });

  it("rejects an invalid email", () => {
    expect(contactSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });
});
