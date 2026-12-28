-- CreateTable
CREATE TABLE "WatchlistFilm" (
    "slug" TEXT NOT NULL,
    "filmTitle" TEXT NOT NULL,
    "year" TEXT NOT NULL DEFAULT '',
    "posterUrl" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WatchlistFilm_pkey" PRIMARY KEY ("slug")
);
