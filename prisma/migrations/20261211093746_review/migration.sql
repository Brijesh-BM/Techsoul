-- CreateEnum
CREATE TYPE "ReviewDecision" AS ENUM ('ACCEPT', 'REQUEST_CHANGES', 'REJECT');

-- CreateEnum
CREATE TYPE "AppealStatus" AS ENUM ('OPEN', 'UPHELD', 'REVERSED_TO_CHANGES', 'REVERSED_TO_ACCEPTED', 'UNANSWERED');

-- CreateEnum
CREATE TYPE "CloseReason" AS ENUM ('SOLVED_ELSEWHERE', 'NO_LONGER_NEEDED', 'REQUIREMENTS_CHANGED', 'OTHER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ProblemActivityType" ADD VALUE 'CHANGES_REQUESTED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'SOLUTION_REJECTED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'SOLUTION_ACCEPTED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'PROBLEM_RESOLVED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'PROBLEM_CLOSED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'PROBLEM_REOPENED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'APPEAL_OPENED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'APPEAL_DECIDED';

-- AlterTable
ALTER TABLE "problems" ADD COLUMN     "closeNote" TEXT,
ADD COLUMN     "closeReason" "CloseReason",
ADD COLUMN     "closedAt" TIMESTAMP(3),
ADD COLUMN     "resolvedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "reviews" (
    "id" TEXT NOT NULL,
    "solutionId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "decision" "ReviewDecision" NOT NULL,
    "feedback" TEXT NOT NULL,
    "licenseId" TEXT,
    "licenseSnapshot" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appeals" (
    "id" TEXT NOT NULL,
    "solutionId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "AppealStatus" NOT NULL DEFAULT 'OPEN',
    "response" TEXT,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appeals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reviews_solutionId_createdAt_idx" ON "reviews"("solutionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "appeals_solutionId_key" ON "appeals"("solutionId");

-- CreateIndex
CREATE INDEX "appeals_status_dueAt_idx" ON "appeals"("status", "dueAt");

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_solutionId_fkey" FOREIGN KEY ("solutionId") REFERENCES "solutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "solution_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_licenseId_fkey" FOREIGN KEY ("licenseId") REFERENCES "licenses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_solutionId_fkey" FOREIGN KEY ("solutionId") REFERENCES "solutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
