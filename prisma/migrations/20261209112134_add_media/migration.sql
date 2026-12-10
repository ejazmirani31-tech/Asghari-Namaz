-- CreateTable
CREATE TABLE "Media" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "url" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'photo',
    "poseKey" TEXT,
    "fiqh" TEXT NOT NULL DEFAULT 'hanafi',
    "altUr" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Step" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "section" TEXT NOT NULL,
    "prayerKey" TEXT,
    "fiqh" TEXT NOT NULL DEFAULT 'hanafi',
    "order" INTEGER NOT NULL,
    "titleUr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL DEFAULT '',
    "titleSk" TEXT NOT NULL DEFAULT '',
    "textUr" TEXT NOT NULL,
    "textEn" TEXT NOT NULL DEFAULT '',
    "textSk" TEXT NOT NULL DEFAULT '',
    "arabic" TEXT NOT NULL DEFAULT '',
    "tag" TEXT,
    "repetitions" INTEGER NOT NULL DEFAULT 1,
    "imageUrl" TEXT NOT NULL DEFAULT '',
    "audioUrl" TEXT NOT NULL DEFAULT '',
    "mediaId" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Step_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "Media" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Step" ("arabic", "audioUrl", "createdAt", "fiqh", "id", "imageUrl", "order", "prayerKey", "published", "repetitions", "section", "tag", "textEn", "textSk", "textUr", "titleEn", "titleSk", "titleUr", "updatedAt") SELECT "arabic", "audioUrl", "createdAt", "fiqh", "id", "imageUrl", "order", "prayerKey", "published", "repetitions", "section", "tag", "textEn", "textSk", "textUr", "titleEn", "titleSk", "titleUr", "updatedAt" FROM "Step";
DROP TABLE "Step";
ALTER TABLE "new_Step" RENAME TO "Step";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
