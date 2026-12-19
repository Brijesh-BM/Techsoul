-- CreateEnum
CREATE TYPE "ContributionKind" AS ENUM ('ROOT_CAUSE', 'REPRODUCTION', 'PARTIAL_FIX', 'TEST', 'FINDING');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ProblemActivityType" ADD VALUE 'CONTRIBUTION_ADDED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'CONTRIBUTION_MARKED_USEFUL';

-- AlterEnum
ALTER TYPE "ReportTargetType" ADD VALUE 'CONTRIBUTION';

-- AlterTable
ALTER TABLE "acceptance_criteria" ADD COLUMN     "required" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "criterion_assessments" ADD COLUMN     "criterionId" TEXT,
ADD COLUMN     "required" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "problems" ADD COLUMN     "isQuick" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reviewWithinDays" INTEGER;

-- AlterTable
ALTER TABLE "solution_artifacts" ADD COLUMN     "criterionIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "contributions" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "kind" "ContributionKind" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "url" TEXT,
    "usefulAt" TIMESTAMP(3),
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contributions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contributions_problemId_createdAt_idx" ON "contributions"("problemId", "createdAt");

-- CreateIndex
CREATE INDEX "contributions_authorId_idx" ON "contributions"("authorId");

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
