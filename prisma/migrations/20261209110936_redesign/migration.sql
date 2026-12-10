/*
  Warnings:

  - You are about to drop the `PrayerStep` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `WuduStep` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "PrayerStep";
PRAGMA foreign_keys=on;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "WuduStep";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "Step" (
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
    "imageUrl" TEXT NOT NULL DEFAULT '',
    "audioUrl" TEXT NOT NULL DEFAULT '',
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Unit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "prayerKey" TEXT NOT NULL,
    "fiqh" TEXT NOT NULL DEFAULT 'hanafi',
    "kind" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Khutba" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "textUr" TEXT NOT NULL DEFAULT '',
    "textEn" TEXT NOT NULL DEFAULT '',
    "textSk" TEXT NOT NULL DEFAULT '',
    "arabic" TEXT NOT NULL DEFAULT '',
    "audioUrl" TEXT NOT NULL DEFAULT '',
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
