import { db } from "@/lib/db";

let seq = 0;
export const unique = () => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export async function makeUser() {
  const id = unique();
  const user = await db.user.create({
    data: {
      email: `${id}@example.test`, username: `u_${id}`, usernameKey: `u_${id}`, passwordHash: "x", trustLevel: 2,
      emailVerifiedAt: new Date(), ageConfirmedAt: new Date(), termsAcceptedAt: new Date(), termsVersion: "test",
      profile: { create: { displayName: "Test person" } },
    },
  });
  return { ...user, emailVerified: true };
}
export type User = Awaited<ReturnType<typeof makeUser>>;

export const form = (fields: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const item of Array.isArray(v) ? v : [v]) f.append(k, item);
  return f;
};

/** Actions end a successful submit with redirect(), which the mock turns into an error. */
export const redirected = (run: Promise<unknown>) =>
  run.then(
    () => null,
    (e: Error) => {
      if (!e.message.startsWith("REDIRECT ")) throw e;
      return e.message.slice("REDIRECT ".length);
    },
  );
