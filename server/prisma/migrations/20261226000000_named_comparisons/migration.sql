ALTER TABLE "SavedCountry" RENAME TO "saved_countries";
ALTER TABLE "saved_countries" RENAME CONSTRAINT "SavedCountry_pkey" TO "saved_countries_pkey";

CREATE TABLE "comparison_sets" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    CONSTRAINT "comparison_sets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "comparison_members" (
    "setId" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    CONSTRAINT "comparison_members_pkey" PRIMARY KEY ("setId", "code"),
    CONSTRAINT "comparison_members_setId_fkey" FOREIGN KEY ("setId")
      REFERENCES "comparison_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "comparison_members_setId_position_key"
    ON "comparison_members"("setId", "position");

-- Preserve the old selection, including incomplete selections, as a named draft.
INSERT INTO "comparison_sets" ("id", "name")
SELECT "id", 'Previous comparison' FROM "Comparison" WHERE cardinality("codes") > 0;
INSERT INTO "comparison_members" ("setId", "code", "position")
SELECT c."id", member.code, (member.ordinality - 1)::INTEGER
FROM "Comparison" c
CROSS JOIN LATERAL unnest(c."codes") WITH ORDINALITY AS member(code, ordinality);
SELECT setval(pg_get_serial_sequence('"comparison_sets"', 'id'),
              COALESCE((SELECT MAX("id") FROM "comparison_sets"), 1),
              EXISTS (SELECT 1 FROM "comparison_sets"));
DROP TABLE "Comparison";
