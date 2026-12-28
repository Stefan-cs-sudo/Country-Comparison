CREATE TABLE "countries" (
    "code" TEXT NOT NULL,
    "commonName" TEXT NOT NULL,
    "officialName" TEXT NOT NULL,
    "flagUrl" TEXT NOT NULL,
    "flagAlt" TEXT NOT NULL,
    "capitals" TEXT[],
    "region" TEXT NOT NULL,
    "subregion" TEXT NOT NULL,
    "population" DOUBLE PRECISION NOT NULL,
    "areaKm2" DOUBLE PRECISION NOT NULL,
    "densityPerKm2" DOUBLE PRECISION,
    "currencies" TEXT[],
    "languages" TEXT[],
    CONSTRAINT "countries_pkey" PRIMARY KEY ("code")
);
