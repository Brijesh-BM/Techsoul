import "server-only";
import { db } from "@/lib/db";

/** How this user can log in, for Settings. */
export async function getSignInMethods(userId: string) {
  return db.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordSet: true, githubLogin: true } });
}
