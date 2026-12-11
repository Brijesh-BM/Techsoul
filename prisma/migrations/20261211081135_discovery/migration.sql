-- AlterTable
ALTER TABLE "problems" ADD COLUMN     "commentCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "participantCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "revisedAt" TIMESTAMP(3),
ADD COLUMN     "solutionCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "bookmarks" (
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("userId","problemId")
);

-- CreateIndex
CREATE INDEX "bookmarks_userId_createdAt_idx" ON "bookmarks"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "bookmarks_problemId_idx" ON "bookmarks"("problemId");

-- CreateIndex
CREATE INDEX "problems_status_lastActivityAt_idx" ON "problems"("status", "lastActivityAt");

-- CreateIndex
CREATE INDEX "problems_status_solutionCount_publishedAt_idx" ON "problems"("status", "solutionCount", "publishedAt");

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: problems published before this migration were last revised at their latest revision.
UPDATE "problems" p SET "revisedAt" = COALESCE(
  (SELECT MAX(r."createdAt") FROM "problem_revisions" r WHERE r."problemId" = p."id"),
  p."publishedAt"
) WHERE p."publishedAt" IS NOT NULL;
