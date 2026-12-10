-- CreateEnum
CREATE TYPE "ProblemStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'OPEN', 'IN_PROGRESS', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED', 'STALE', 'REMOVED');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT');

-- CreateEnum
CREATE TYPE "EstimatedEffort" AS ENUM ('UNDER_2_HOURS', 'HALF_DAY', 'ONE_TO_THREE_DAYS', 'WEEK_PLUS');

-- CreateEnum
CREATE TYPE "HelpLevel" AS ENUM ('EXPLANATION', 'TECHNICAL_SOLUTION', 'COMPLETE_IMPLEMENTATION');

-- CreateEnum
CREATE TYPE "ProblemVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "ProblemActivityType" AS ENUM ('PROBLEM_CREATED', 'PROBLEM_UPDATED');

-- CreateEnum
CREATE TYPE "ModerationDecision" AS ENUM ('APPROVED', 'RETURNED');

-- CreateEnum
CREATE TYPE "FileScanStatus" AS ENUM ('PENDING', 'CLEAN', 'FLAGGED');

-- CreateEnum
CREATE TYPE "ResourceKind" AS ENUM ('SCREENSHOT', 'VIDEO', 'LOG', 'DOCUMENT', 'CODE', 'REPOSITORY', 'DATASET', 'MODEL', 'CONFIG', 'DIAGRAM', 'DOCUMENTATION', 'OTHER');

-- CreateTable
CREATE TABLE "problems" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "status" "ProblemStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "ProblemVisibility" NOT NULL DEFAULT 'PUBLIC',
    "title" TEXT NOT NULL DEFAULT '',
    "summary" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "currentBehavior" TEXT NOT NULL DEFAULT '',
    "expectedBehavior" TEXT NOT NULL DEFAULT '',
    "attempted" TEXT NOT NULL DEFAULT '',
    "constraints" TEXT,
    "difficulty" "Difficulty",
    "estimatedEffort" "EstimatedEffort",
    "templateId" TEXT,
    "templateVersion" INTEGER,
    "templateData" JSONB NOT NULL DEFAULT '{}',
    "authorizationStatement" TEXT,
    "authorizationConfirmedAt" TIMESTAMP(3),
    "expectedOutcome" TEXT NOT NULL DEFAULT '',
    "helpLevel" "HelpLevel",
    "deadlineAt" TIMESTAMP(3),
    "moderationNote" TEXT,
    "publishedAt" TIMESTAMP(3),
    "submittedForReviewAt" TIMESTAMP(3),
    "resolvedSolutionId" TEXT,
    "staleAt" TIMESTAMP(3),
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentRevision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    -- Generated full-text vector (title A, summary B, description C). Hand-edited: Prisma cannot express generated columns.
    "searchVector" tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
        setweight(to_tsvector('english', coalesce("summary", '')), 'B') ||
        setweight(to_tsvector('english', coalesce("description", '')), 'C')
    ) STORED,

    CONSTRAINT "problems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_technologies" (
    "problemId" TEXT NOT NULL,
    "technologyId" TEXT NOT NULL,

    CONSTRAINT "problem_technologies_pkey" PRIMARY KEY ("problemId","technologyId")
);

-- CreateTable
CREATE TABLE "acceptance_criteria" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "acceptance_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_templates" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "domainId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "fields" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "problem_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_revisions" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "authorId" TEXT,
    "changeSummary" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "problem_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_activities" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "actorId" TEXT,
    "type" "ProblemActivityType" NOT NULL,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "problem_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_moderations" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "moderatorId" TEXT,
    "decision" "ModerationDecision" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "problem_moderations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_objects" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "ownerId" TEXT,
    "originalName" TEXT NOT NULL,
    "extension" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "scanStatus" "FileScanStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_objects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_resources" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "kind" "ResourceKind" NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT,
    "fileId" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "problem_resources_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "problems_creatorId_status_idx" ON "problems"("creatorId", "status");

-- CreateIndex
CREATE INDEX "problems_status_publishedAt_idx" ON "problems"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "problems_domainId_status_idx" ON "problems"("domainId", "status");

-- CreateIndex
CREATE INDEX "problems_categoryId_status_idx" ON "problems"("categoryId", "status");

-- CreateIndex
CREATE INDEX "problems_searchVector_idx" ON "problems" USING GIN ("searchVector");

-- CreateIndex
CREATE INDEX "problem_technologies_technologyId_idx" ON "problem_technologies"("technologyId");

-- CreateIndex
CREATE INDEX "acceptance_criteria_problemId_order_idx" ON "acceptance_criteria"("problemId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "problem_templates_key_key" ON "problem_templates"("key");

-- CreateIndex
CREATE INDEX "problem_templates_domainId_idx" ON "problem_templates"("domainId");

-- CreateIndex
CREATE UNIQUE INDEX "problem_revisions_problemId_number_key" ON "problem_revisions"("problemId", "number");

-- CreateIndex
CREATE INDEX "problem_activities_problemId_createdAt_idx" ON "problem_activities"("problemId", "createdAt");

-- CreateIndex
CREATE INDEX "problem_moderations_problemId_createdAt_idx" ON "problem_moderations"("problemId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "file_objects_key_key" ON "file_objects"("key");

-- CreateIndex
CREATE INDEX "file_objects_ownerId_idx" ON "file_objects"("ownerId");

-- CreateIndex
CREATE INDEX "file_objects_sha256_idx" ON "file_objects"("sha256");

-- CreateIndex
CREATE INDEX "problem_resources_problemId_order_idx" ON "problem_resources"("problemId", "order");

-- AddForeignKey
ALTER TABLE "problems" ADD CONSTRAINT "problems_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problems" ADD CONSTRAINT "problems_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problems" ADD CONSTRAINT "problems_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "domains"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problems" ADD CONSTRAINT "problems_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "problem_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_technologies" ADD CONSTRAINT "problem_technologies_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_technologies" ADD CONSTRAINT "problem_technologies_technologyId_fkey" FOREIGN KEY ("technologyId") REFERENCES "technologies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acceptance_criteria" ADD CONSTRAINT "acceptance_criteria_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_templates" ADD CONSTRAINT "problem_templates_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "domains"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_revisions" ADD CONSTRAINT "problem_revisions_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_revisions" ADD CONSTRAINT "problem_revisions_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_activities" ADD CONSTRAINT "problem_activities_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_activities" ADD CONSTRAINT "problem_activities_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_moderations" ADD CONSTRAINT "problem_moderations_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_moderations" ADD CONSTRAINT "problem_moderations_moderatorId_fkey" FOREIGN KEY ("moderatorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_objects" ADD CONSTRAINT "file_objects_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_resources" ADD CONSTRAINT "problem_resources_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_resources" ADD CONSTRAINT "problem_resources_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "file_objects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
