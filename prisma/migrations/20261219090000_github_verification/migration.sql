-- CreateEnum
CREATE TYPE "VerificationKind" AS ENUM ('REPRODUCTION', 'CONTROLLED_TEST');

-- AlterEnum
ALTER TYPE "ReportTargetType" ADD VALUE 'VERIFICATION';

-- AlterTable
ALTER TABLE "solution_artifacts" ADD COLUMN     "commitSha" TEXT,
ADD COLUMN     "githubSnapshot" JSONB;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "githubId" TEXT,
ADD COLUMN     "githubLogin" TEXT,
ADD COLUMN     "passwordSet" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "verification_records" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "verifierId" TEXT NOT NULL,
    "kind" "VerificationKind" NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "method" TEXT NOT NULL,
    "environment" TEXT,
    "commitSha" TEXT,
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pending_github_signups" (
    "id" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "githubLogin" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pending_github_signups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "verification_records_verifierId_idx" ON "verification_records"("verifierId");

-- CreateIndex
CREATE UNIQUE INDEX "verification_records_versionId_verifierId_kind_key" ON "verification_records"("versionId", "verifierId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "users_githubId_key" ON "users"("githubId");

-- AddForeignKey
ALTER TABLE "verification_records" ADD CONSTRAINT "verification_records_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "solution_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_records" ADD CONSTRAINT "verification_records_verifierId_fkey" FOREIGN KEY ("verifierId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

