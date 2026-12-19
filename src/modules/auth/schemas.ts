import { z } from "zod";

/** Version of the terms a user accepts at signup. Bump when the legal text changes (Blueprint E.6). */
export const TERMS_VERSION = "draft-2026-12";

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/** Usernames that would collide with routes, roles or impersonation. */
const RESERVED_USERNAMES = new Set([
  "admin", "administrator", "api", "app", "auth", "bookmarks", "community", "explore", "help",
  "home", "login", "logout", "me", "media", "moderator", "my-problems", "my-solutions", "new",
  "notifications", "onboarding", "problems", "profile", "root", "settings", "signup", "solutions",
  "staff", "support", "system", "techsoul", "terms", "privacy", "u", "user", "users", "about", "faq", "contact", "for-teams", "teams", "space",
]);

// Small deny-list of the most common passwords; length (10+) does most of the work (NIST SP 800-63B).
const COMMON_PASSWORDS = new Set([
  "1234567890", "12345678910", "0123456789", "qwertyuiop", "password12", "password123",
  "password1234", "iloveyou12", "letmein123", "welcome123", "abc1234567", "qwerty1234",
  "1q2w3e4r5t", "admin12345", "techsoul123", "aaaaaaaaaa",
]);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long.")
  .pipe(z.email("Enter a valid email address."));

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(30, "Username must be at most 30 characters.")
  .regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/, "Start with a letter; use only letters, numbers, - and _.")
  .refine((v) => !/[-_]{2}/.test(v), "Don't use two symbols in a row.")
  .refine((v) => !RESERVED_USERNAMES.has(v.toLowerCase()), "This username is reserved.");

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`)
  .refine((v) => !COMMON_PASSWORDS.has(v.toLowerCase()), "This password is too common.");

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name.")
  .max(60, "Name must be at most 60 characters.");

const mustBeChecked = (message: string) =>
  z.preprocess((v) => v === "on" || v === "true" || v === true, z.literal(true, { message }));

export const signupSchema = z
  .object({
    displayName: displayNameSchema,
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    ageConfirmed: mustBeChecked("You must be 18 or older to use Techsoul."),
    termsAccepted: mustBeChecked("Please accept the terms to continue."),
  })
  .refine((d) => !d.password.toLowerCase().includes(d.email.split("@")[0] ?? "\u0000"), {
    path: ["password"],
    message: "Your password shouldn't contain your email name.",
  });

/** Finishing a sign-up started with GitHub: the email comes from GitHub and there is no password. */
export const githubSignupSchema = z.object({
  displayName: displayNameSchema,
  username: usernameSchema,
  ageConfirmed: mustBeChecked("You must be 18 or older to use Techsoul."),
  termsAccepted: mustBeChecked("Please accept the terms to continue."),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match.",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(PASSWORD_MAX),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match.",
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from the current one.",
  });

/** Shape returned by every form action: field errors + a form-level message. */
export type FormState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Echo of non-secret submitted values so forms keep their input after an error. */
  values?: Record<string, string>;
};

/** Flatten Zod issues to the first message per field. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
