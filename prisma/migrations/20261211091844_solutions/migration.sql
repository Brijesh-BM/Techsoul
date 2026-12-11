-- CreateEnum
CREATE TYPE "SolutionStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'REVISED', 'ACCEPTED', 'REJECTED', 'APPEALED', 'NOT_SELECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "AiDisclosure" AS ENUM ('NONE', 'ASSISTED', 'SUBSTANTIAL');

-- CreateEnum
CREATE TYPE "ArtifactFamily" AS ENUM ('CODE', 'PROJECT', 'DOCUMENT', 'DATA', 'AI_ML', 'INFRASTRUCTURE', 'API', 'DESIGN_HARDWARE', 'MEDIA_EVIDENCE');

-- CreateEnum
CREATE TYPE "ArtifactSource" AS ENUM ('FILE', 'LINK', 'SNIPPET');

-- CreateEnum
CREATE TYPE "CriterionResult" AS ENUM ('MET', 'PARTIAL', 'NOT_MET');

-- CreateEnum
CREATE TYPE "AssessmentBy" AS ENUM ('SOLVER', 'CREATOR');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ProblemActivityType" ADD VALUE 'SOLUTION_SUBMITTED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'SOLUTION_REVISED';
ALTER TYPE "ProblemActivityType" ADD VALUE 'SOLUTION_WITHDRAWN';

-- CreateTable
CREATE TABLE "licenses" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "url" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "licenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solutions" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "solverId" TEXT NOT NULL,
    "status" "SolutionStatus" NOT NULL DEFAULT 'DRAFT',
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "submittedVersion" INTEGER,
    "firstSubmittedAt" TIMESTAMP(3),
    "lastSubmittedAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "withdrawnAt" TIMESTAMP(3),
    "honorableMention" BOOLEAN NOT NULL DEFAULT false,
    "honorableNote" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solution_versions" (
    "id" TEXT NOT NULL,
    "solutionId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "summary" TEXT NOT NULL DEFAULT '',
    "explanation" TEXT NOT NULL DEFAULT '',
    "instructions" TEXT,
    "noEvidenceReason" TEXT,
    "aiDisclosure" "AiDisclosure",
    "licenseId" TEXT,
    "changeNote" TEXT,
    "problemRevision" INTEGER,
    "termsVersion" TEXT,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solution_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solution_artifacts" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "family" "ArtifactFamily" NOT NULL,
    "source" "ArtifactSource" NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT,
    "fileId" TEXT,
    "snippet" TEXT,
    "language" TEXT,
    "isEvidence" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "solution_artifacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "criterion_assessments" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "by" "AssessmentBy" NOT NULL,
    "criterionIndex" INTEGER NOT NULL,
    "criterionText" TEXT NOT NULL,
    "result" "CriterionResult" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "criterion_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solution_status_events" (
    "id" TEXT NOT NULL,
    "solutionId" TEXT NOT NULL,
    "from" "SolutionStatus",
    "to" "SolutionStatus" NOT NULL,
    "actorId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "solution_status_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "solutions_problemId_status_idx" ON "solutions"("problemId", "status");

-- CreateIndex
CREATE INDEX "solutions_solverId_status_idx" ON "solutions"("solverId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "solutions_problemId_solverId_key" ON "solutions"("problemId", "solverId");

-- CreateIndex
CREATE UNIQUE INDEX "solution_versions_solutionId_number_key" ON "solution_versions"("solutionId", "number");

-- CreateIndex
CREATE INDEX "solution_artifacts_versionId_order_idx" ON "solution_artifacts"("versionId", "order");

-- CreateIndex
CREATE INDEX "solution_artifacts_fileId_idx" ON "solution_artifacts"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "criterion_assessments_versionId_by_criterionIndex_key" ON "criterion_assessments"("versionId", "by", "criterionIndex");

-- CreateIndex
CREATE INDEX "solution_status_events_solutionId_createdAt_idx" ON "solution_status_events"("solutionId", "createdAt");

-- AddForeignKey
ALTER TABLE "solutions" ADD CONSTRAINT "solutions_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solutions" ADD CONSTRAINT "solutions_solverId_fkey" FOREIGN KEY ("solverId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_versions" ADD CONSTRAINT "solution_versions_solutionId_fkey" FOREIGN KEY ("solutionId") REFERENCES "solutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_versions" ADD CONSTRAINT "solution_versions_licenseId_fkey" FOREIGN KEY ("licenseId") REFERENCES "licenses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_artifacts" ADD CONSTRAINT "solution_artifacts_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "solution_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_artifacts" ADD CONSTRAINT "solution_artifacts_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "file_objects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "criterion_assessments" ADD CONSTRAINT "criterion_assessments_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "solution_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_status_events" ADD CONSTRAINT "solution_status_events_solutionId_fkey" FOREIGN KEY ("solutionId") REFERENCES "solutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_status_events" ADD CONSTRAINT "solution_status_events_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
