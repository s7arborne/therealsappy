import { useCallback, useEffect, useRef } from "react";

const MESSAGE = "Discard your unsaved changes?";

/**
 * Warns before unsaved edits are lost, whether by closing the tab, following a link or closing
 * a dialog. Call `markDirty` on input, `markSaved` after saving, and `confirmLeave` before closing.
 */
export function useUnsavedChanges() {
  const dirty = useRef(false);

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.("a[href]");
      if (!dirty.current || !link || link.getAttribute("target") === "_blank" || e.ctrlKey || e.metaKey) return;
      if (window.confirm(MESSAGE)) dirty.current = false;
      else { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const markDirty = useCallback(() => { dirty.current = true; }, []);
  const markSaved = useCallback(() => { dirty.current = false; }, []);
  const confirmLeave = useCallback(() => !dirty.current || window.confirm(MESSAGE), []);
  return { markDirty, markSaved, confirmLeave };
}
