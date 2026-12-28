import { useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Whether the "add" form is open. It's kept in the address, so the phone's quick buttons can open it. */
export function useNewParam(): [boolean, (open: boolean) => void] {
  const open = useSearchParams().has("new");
  const pathname = usePathname();
  const set = useCallback((next: boolean) => window.history.replaceState(null, "", next ? `${pathname}?new=1` : pathname), [pathname]);
  return [open, set];
}
