import "server-only";
import { notFound } from "next/navigation";
import { requireUser, type CurrentUser } from "@/modules/auth/dal";

/** Staff pages (moderators and admins). Others get a 404, so the area isn't advertised. */
export async function requireStaff(path: string): Promise<CurrentUser> {
  const user = await requireUser(path);
  if (user.role !== "MODERATOR" && user.role !== "ADMIN") notFound();
  return user;
}
