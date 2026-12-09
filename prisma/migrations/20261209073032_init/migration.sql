-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "WuduStep" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order" INTEGER NOT NULL,
    "titleUr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL DEFAULT '',
    "titleSk" TEXT NOT NULL DEFAULT '',
    "bodyUr" TEXT NOT NULL,
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "bodySk" TEXT NOT NULL DEFAULT '',
    "arabic" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL DEFAULT '',
    "audioUrl" TEXT NOT NULL DEFAULT '',
    "repetitions" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Prayer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "nameUr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL DEFAULT '',
    "nameSk" TEXT NOT NULL DEFAULT '',
    "rakats" TEXT NOT NULL DEFAULT '',
    "categoryUr" TEXT NOT NULL DEFAULT '',
    "categoryEn" TEXT NOT NULL DEFAULT '',
    "introUr" TEXT NOT NULL DEFAULT '',
    "introEn" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PrayerStep" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "prayerId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "titleUr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL DEFAULT '',
    "titleSk" TEXT NOT NULL DEFAULT '',
    "bodyUr" TEXT NOT NULL,
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "bodySk" TEXT NOT NULL DEFAULT '',
    "arabic" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL DEFAULT '',
    "audioUrl" TEXT NOT NULL DEFAULT '',
    "repetitions" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PrayerStep_prayerId_fkey" FOREIGN KEY ("prayerId") REFERENCES "Prayer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Dua" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order" INTEGER NOT NULL DEFAULT 0,
    "titleUr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL DEFAULT '',
    "titleSk" TEXT NOT NULL DEFAULT '',
    "arabic" TEXT NOT NULL DEFAULT '',
    "translit" TEXT NOT NULL DEFAULT '',
    "bodyUr" TEXT NOT NULL DEFAULT '',
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "bodySk" TEXT NOT NULL DEFAULT '',
    "audioUrl" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT 'daily',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Azkar" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order" INTEGER NOT NULL DEFAULT 0,
    "titleUr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL DEFAULT '',
    "titleSk" TEXT NOT NULL DEFAULT '',
    "arabic" TEXT NOT NULL DEFAULT '',
    "bodyUr" TEXT NOT NULL DEFAULT '',
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "bodySk" TEXT NOT NULL DEFAULT '',
    "count" INTEGER NOT NULL DEFAULT 1,
    "audioUrl" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT 'azkar',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Tasbeeh" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order" INTEGER NOT NULL DEFAULT 0,
    "nameUr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL DEFAULT '',
    "nameSk" TEXT NOT NULL DEFAULT '',
    "arabic" TEXT NOT NULL,
    "target" INTEGER NOT NULL DEFAULT 33,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Prayer_key_key" ON "Prayer"("key");
