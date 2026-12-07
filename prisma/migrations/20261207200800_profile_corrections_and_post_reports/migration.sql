CREATE TYPE "MistakeReportTargetType" AS ENUM ('app_label', 'post_owner');

ALTER TABLE "MistakeReport"
ADD COLUMN "targetType" "MistakeReportTargetType" NOT NULL DEFAULT 'app_label',
ADD COLUMN "targetId" TEXT,
ADD COLUMN "targetOwnerId" TEXT;

CREATE INDEX "MistakeReport_targetType_targetOwnerId_createdAt_idx"
ON "MistakeReport"("targetType", "targetOwnerId", "createdAt");

ALTER TABLE "MistakeReport"
ADD CONSTRAINT "MistakeReport_targetOwnerId_fkey"
FOREIGN KEY ("targetOwnerId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CommunityContentReport"
ALTER COLUMN "questionId" DROP NOT NULL;

ALTER TABLE "CommunityContentReport"
ADD COLUMN "responseId" TEXT;

CREATE UNIQUE INDEX "CommunityContentReport_responseId_reporterId_key"
ON "CommunityContentReport"("responseId", "reporterId");

ALTER TABLE "CommunityContentReport"
ADD CONSTRAINT "CommunityContentReport_responseId_fkey"
FOREIGN KEY ("responseId") REFERENCES "TeacherResponse"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
