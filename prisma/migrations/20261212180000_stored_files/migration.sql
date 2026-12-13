-- Uploaded files live in the database, so a serverless host can save them
-- without a writable project folder.
CREATE TABLE "StoredFile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL DEFAULT '',
    "mime" TEXT NOT NULL DEFAULT 'application/octet-stream',
    "kind" TEXT NOT NULL DEFAULT 'file',
    "size" INTEGER NOT NULL DEFAULT 0,
    "data" BLOB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
