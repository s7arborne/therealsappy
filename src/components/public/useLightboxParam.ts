import { usePathname, useSearchParams } from "next/navigation";

/** Keeps the open lightbox item in the URL, so each one can be linked to and Back closes it. */
export function useLightboxParam(name: string, ids: string[]) {
  const pathname = usePathname();
  const params = useSearchParams();
  const index = ids.indexOf(params.get(name) ?? "");

  const href = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set(name, id); else next.delete(name);
    return next.size ? `${pathname}?${next}` : pathname;
  };

  return {
    index,
    href,
    open: (id: string) => window.history.pushState(null, "", href(id)),
    show: (i: number) => window.history.replaceState(null, "", href(ids[i])),
    close: () => window.history.replaceState(null, "", href(null)),
  };
}
