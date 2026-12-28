import Image from "next/image";

/** Spotify's own logo, which its design rules ask for next to its content. Never smaller than 70px. */
export function SpotifyLogo({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="spotify-logo" aria-label="Open Spotify">
      <Image src="/spotify-black.svg" alt="" width={84} height={23} unoptimized className="on-light" />
      <Image src="/spotify-white.svg" alt="" width={84} height={23} unoptimized className="on-dark" />
    </a>
  );
}
