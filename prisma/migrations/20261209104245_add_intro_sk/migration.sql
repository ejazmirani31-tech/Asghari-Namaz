-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Prayer" (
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
    "introSk" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Prayer" ("categoryEn", "categoryUr", "createdAt", "id", "introEn", "introUr", "key", "nameEn", "nameSk", "nameUr", "order", "rakats", "updatedAt") SELECT "categoryEn", "categoryUr", "createdAt", "id", "introEn", "introUr", "key", "nameEn", "nameSk", "nameUr", "order", "rakats", "updatedAt" FROM "Prayer";
DROP TABLE "Prayer";
ALTER TABLE "new_Prayer" RENAME TO "Prayer";
CREATE UNIQUE INDEX "Prayer_key_key" ON "Prayer"("key");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
