export const PROJECT_STATUSES = ["Live", "In progress", "Paused", "Archived"];

const web = (url: string) => (/^https?:\/\//i.test(url) && URL.canParse(url) ? url : "");

/** The links worth showing. Placeholders like "#" don't count, and a GitHub address is the code, not the live site. */
export function projectLinks(p: { url: string; repoUrl: string }): { live: string; repo: string } {
  const [url, repo] = [web(p.url), web(p.repoUrl)];
  return !repo && url && new URL(url).hostname.replace(/^www\./, "") === "github.com" ? { live: "", repo: url } : { live: url, repo };
}

/** Where the whole card goes: its own page first, then the live site, then the code. */
export function projectHref(p: { slug: string | null; url: string; repoUrl: string }): string | undefined {
  const { live, repo } = projectLinks(p);
  return p.slug ? `/projects/${p.slug}` : live || repo || undefined;
}
