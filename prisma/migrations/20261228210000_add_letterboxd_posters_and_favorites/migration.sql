-- CreateTable
CREATE TABLE "LetterboxdPoster" (
    "slug" TEXT NOT NULL,
    "posterUrl" TEXT NOT NULL,

    CONSTRAINT "LetterboxdPoster_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "FavoriteFilm" (
    "slug" TEXT NOT NULL,
    "filmTitle" TEXT NOT NULL,
    "year" TEXT NOT NULL DEFAULT '',
    "posterUrl" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FavoriteFilm_pkey" PRIMARY KEY ("slug")
);

-- Starting data, read from the Letterboxd profile
INSERT INTO "LetterboxdPoster" ("slug", "posterUrl") VALUES
    ('charlie-and-the-chocolate-factory', 'https://a.ltrbxd.com/resized/alternative-poster/5/1/9/3/2/p/Oop38B7iJdykEkpAhNZKbEz91t-0-600-0-900-crop.jpg?v=e2b0ae188b'),
    ('wonka', 'https://a.ltrbxd.com/resized/alternative-poster/7/0/6/0/8/3/p/6UktQYe7ZCAh3sSXthSyKJliLMy-0-600-0-900-crop.jpg?v=80d6fc3c11'),
    ('knives-out-2019', 'https://a.ltrbxd.com/resized/alternative-poster/4/7/5/3/7/0/p/yxKRuhugMyUgsBenhYShJS6hlrE-0-600-0-900-crop.jpg?v=615176969e'),
    ('dune-part-three', 'https://a.ltrbxd.com/resized/alternative-poster/1/0/5/7/4/6/1/p/b3AFdMyB1krBo8jzqyyCDZ2C0Jl-0-600-0-900-crop.jpg?v=4f14940889'),
    ('avengers-doomsday', 'https://a.ltrbxd.com/resized/alternative-poster/9/0/3/8/8/9/p/d0hGcjJg78vBiRtkszBCN0DOrCm-0-600-0-900-crop.jpg?v=c4eb21bcc3'),
    ('dune-part-two', 'https://a.ltrbxd.com/resized/alternative-poster/6/1/7/4/4/3/p/9uGka4fkzXgcir5bO6kELz5JLAf-0-600-0-900-crop.jpg?v=a908864c75'),
    ('you-can-see-everything', 'https://a.ltrbxd.com/resized/alternative-poster/1/6/2/9/4/4/3/p/qhFWz1BsEMg5rcs6TAstmGQggMT-0-600-0-900-crop.jpg?v=fe4e7a4ebd'),
    ('oldboy', 'https://a.ltrbxd.com/resized/alternative-poster/5/1/4/5/4/p/xT3lXTBV964XXssshsFStSc3n0N-0-600-0-900-crop.jpg?v=d49ac50cef');

INSERT INTO "FavoriteFilm" ("slug", "filmTitle", "year", "posterUrl", "order") VALUES
    ('spider-man-2', 'Spider-Man 2', '2004', 'https://a.ltrbxd.com/resized/alternative-poster/5/1/5/6/0/p/plvv0gzpYXJTnkaiLboFDc7KfYJ-0-600-0-900-crop.jpg?v=e061f9fe94', 0),
    ('the-nice-guys', 'The Nice Guys', '2016', 'https://a.ltrbxd.com/resized/alternative-poster/2/1/6/3/0/1/p/oSyPYtNPMyISPzV9Lhflua8TdZ4-0-600-0-900-crop.jpg?v=cc57c806b0', 1),
    ('drive-2011', 'Drive', '2011', 'https://a.ltrbxd.com/resized/alternative-poster/2/7/7/p/uOjhhQ65rEdGZjmHCp8Mehsndml-0-600-0-900-crop.jpg?v=fd63c18db5', 2),
    ('crazy-stupid-love', 'Crazy, Stupid, Love.', '2011', 'https://a.ltrbxd.com/resized/alternative-poster/1/5/0/5/1/p/l31p6F0HSuDFuE4LZEWt6IFfC79-0-600-0-900-crop.jpg?v=98678b5cd1', 3);
