"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useUnsavedChanges } from "./useUnsavedChanges";

interface AdminDialogProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function AdminDialog({ open, ...props }: AdminDialogProps) {
  return open ? <OpenDialog {...props} /> : null;
}

// Mounted only while open, so every opening starts with no unsaved changes.
function OpenDialog({ title, onClose, children }: Omit<AdminDialogProps, "open">) {
  const { markDirty, confirmLeave } = useUnsavedChanges();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && confirmLeave()) onClose(); };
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
    const stops = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex='0']")]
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
    <div role="dialog" aria-modal="true" aria-label={title} onInput={markDirty} onKeyDown={keepFocus}
      style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="admin-overlay" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.7)", backdropFilter: "blur(4px)" }} onClick={requestClose} />
      <div ref={box} tabIndex={-1} className="glass admin-modal" style={{ position: "relative", zIndex: 1, width: "min(600px,95vw)", maxHeight: "90vh",
        overflow: "auto", borderRadius: 22, outline: "none", padding: "32px 28px", background: "var(--panel)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>{title}</h2>
          <button type="button" onClick={requestClose} className="admin-icon-btn" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
