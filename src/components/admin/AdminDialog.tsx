"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useUnsavedChanges } from "./useUnsavedChanges";

interface AdminDialogProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Asks before closing with unsaved changes. Turn off when the page keeps them itself. */
  guard?: boolean;
}

export function AdminDialog({ open, ...props }: AdminDialogProps) {
  return open ? <OpenDialog {...props} /> : null;
}

// Mounted only while open, so every opening starts with no unsaved changes.
function OpenDialog({ title, onClose, children, guard = true }: Omit<AdminDialogProps, "open">) {
  const { markDirty, confirmLeave } = useUnsavedChanges();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && confirmLeave()) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, confirmLeave]);

  // Keep the keyboard inside while open, then hand it back to the button that opened this.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => opener?.focus();
  }, []);
  const keepFocus = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const stops = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled):not([tabindex='-1']),summary,[tabindex='0']")]
      .filter(el => el.checkVisibility());
    const [first, last] = [stops[0], stops.at(-1)];
    const at = document.activeElement;
    if (e.shiftKey ? at === first || at === box.current : at === last) {
      e.preventDefault();
      (e.shiftKey ? last : first)?.focus();
    }
  };

  const requestClose = () => { if (confirmLeave()) onClose(); };

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="admin-layer" onInput={guard ? markDirty : undefined} onKeyDown={keepFocus}>
      <div className="admin-overlay" onClick={requestClose} />
      <div ref={box} tabIndex={-1} className="admin-sheet admin-modal">
        <div className="admin-sheet-head">
          <h2>{title}</h2>
          <button type="button" onClick={requestClose} className="admin-icon-btn" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
