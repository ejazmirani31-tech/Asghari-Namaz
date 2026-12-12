-- Two separate Friday khutbas, each with Arabic text, Urdu and Saraiki
-- translations, a photo and one recording per language.
ALTER TABLE "Khutba" ADD COLUMN "slug" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Khutba" ADD COLUMN "order" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Khutba" ADD COLUMN "titleUr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Khutba" ADD COLUMN "titleEn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Khutba" ADD COLUMN "titleSk" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Khutba" ADD COLUMN "sourceRef" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Khutba" ADD COLUMN "audioUrlUr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Khutba" ADD COLUMN "audioUrlSk" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Khutba" ADD COLUMN "imageUrl" TEXT NOT NULL DEFAULT '';
