ALTER TABLE "countries"
  ALTER COLUMN "population" DROP NOT NULL,
  ALTER COLUMN "areaKm2" DROP NOT NULL,
  ADD COLUMN "lastRefreshedAt" TIMESTAMP(3);

-- Old zeroes may have represented missing data; the next refresh restores real zeroes.
UPDATE "countries"
SET "densityPerKm2" = NULL
WHERE "population" = 0 OR "areaKm2" = 0;
UPDATE "countries" SET "population" = NULL WHERE "population" = 0;
UPDATE "countries" SET "areaKm2" = NULL WHERE "areaKm2" = 0;
