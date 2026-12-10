/**
 * Grant or remove a staff role until the admin area exists (Phase 8). Recorded in the audit log.
 * Usage: npm run user:role -- <email> <USER|MODERATOR|ADMIN>
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const ROLES = ["USER", "MODERATOR", "ADMIN"] as const;
type Role = (typeof ROLES)[number];

async function main() {
  const [email, role] = process.argv.slice(2);
  if (!email || !ROLES.includes(role as Role)) {
    console.error("Usage: npm run user:role -- <email> <USER|MODERATOR|ADMIN>");
    process.exitCode = 1;
    return;
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, role: true } });
    if (!user) {
      console.error("No user with that email.");
      process.exitCode = 1;
      return;
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { role: role as Role } }),
      prisma.auditLog.create({
        data: { action: "admin.user.set_role", targetType: "User", targetId: user.id, metadata: { from: user.role, to: role } },
      }),
    ]);
    console.log(`Role changed from ${user.role} to ${role}.`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
