-- Prayer image and audio management: link steps to a pose and a recitation block,
-- and give every tasbeeh its own male voice recordings.
ALTER TABLE "Step" ADD COLUMN "poseKey" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Step" ADD COLUMN "blockKey" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Tasbeeh" ADD COLUMN "audioUrl" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Tasbeeh" ADD COLUMN "audioUrlAr" TEXT NOT NULL DEFAULT '';
