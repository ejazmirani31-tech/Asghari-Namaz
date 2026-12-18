-- Saved picture display settings for Namaz learning images.
-- Fit is the default mode: the whole picture stays visible.
ALTER TABLE "Media" ADD COLUMN "displayMode" TEXT NOT NULL DEFAULT 'fit';
ALTER TABLE "Media" ADD COLUMN "zoom" REAL NOT NULL DEFAULT 1;
ALTER TABLE "Media" ADD COLUMN "offsetX" REAL NOT NULL DEFAULT 0;
ALTER TABLE "Media" ADD COLUMN "offsetY" REAL NOT NULL DEFAULT 0;
