-- Separate recorded Arabic audio for duas and azkar.
ALTER TABLE "Dua" ADD COLUMN "audioUrlAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Azkar" ADD COLUMN "audioUrlAr" TEXT NOT NULL DEFAULT '';
