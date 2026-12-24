CREATE SCHEMA IF NOT EXISTS "public";

CREATE TABLE "SavedCountry" (
    "code" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "position" INTEGER NOT NULL,
    CONSTRAINT "SavedCountry_pkey" PRIMARY KEY ("code")
);

CREATE TABLE "Comparison" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "codes" TEXT[],
    CONSTRAINT "Comparison_pkey" PRIMARY KEY ("id")
);
