import Image from "next/image";

/** The notice and logo TMDB's terms ask for wherever its data is used. */
export function TmdbCredit() {
  return (
    <p className="tmdb-credit">
      <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">
        <Image src="/tmdb.svg" alt="TMDB" width={70} height={9} unoptimized />
      </a>
      This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
    </p>
  );
}
