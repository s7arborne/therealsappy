/** True when a key press belongs to something else: a field, a key combination or an open modal. */
export function shortcutBlocked(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return true;
  const target = e.target as HTMLElement | null;
  if (target?.closest?.("input,textarea,select,[contenteditable]:not([contenteditable='false'])")) return true;
  return !!document.querySelector("dialog[open],[aria-modal='true']");
}
