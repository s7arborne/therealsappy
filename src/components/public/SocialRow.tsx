import type { Social } from "@prisma/client";
import { primarySocials } from "@/lib/socials";
import { PlatformIcon } from "./PlatformIcon";

/** Compact icon links to LinkedIn, X and Instagram. */
export function SocialRow({ socials }: { socials: Social[] }) {
  const links = primarySocials(socials);
  if (!links.length) return null;
  return (
    <div className="social-row">
      {links.map(s => (
        <a key={s.id} href={s.url} target="_blank" rel="me noopener noreferrer" aria-label={s.label} title={s.label}>
          <PlatformIcon platform={s.platform} />
        </a>
      ))}
    </div>
  );
}
