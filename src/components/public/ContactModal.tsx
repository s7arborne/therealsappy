"use client";
import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { SquarePen, Copy, Check, X } from "lucide-react";
import type { Social } from "@prisma/client";
import { shortcutBlocked } from "@/lib/shortcuts";
import { profileSocials } from "@/lib/socials";
import { PlatformIcon } from "./PlatformIcon";

export function ContactModal({ socials }: { socials: Social[] }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const email = socials.find(s => s.platform === "email");
  const others = profileSocials(socials);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !shortcutBlocked(e)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("open-contact", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("open-contact", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // A native modal keeps the keyboard inside, closes on Escape and returns focus to the opener.
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    const opener = document.activeElement as HTMLElement | null;
    el.showModal();
    // The dialog has already left the page by now, so focus has to be handed back here.
    return () => { el.close(); opener?.focus(); };
  }, [open]);

  const copyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email.handle || email.url.replace(/^mailto:/, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  if (!open) return null;

  const btn: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 8, padding: "9px 14px",
    border: "1px solid var(--glass-bd)", borderRadius: 7, background: "var(--glass)",
    color: "var(--fg)", fontSize: 13.5, fontWeight: 500, cursor: "pointer", textDecoration: "none",
  };
  const rowLabel: React.CSSProperties = { fontSize: 17, fontWeight: 600, letterSpacing: "-.01em" };
  const rowSub: React.CSSProperties = { color: "var(--muted)", fontSize: 13.5, marginTop: 4 };

  return (
    <dialog
      ref={dialog}
      className="contact-dialog"
      onCancel={e => { e.preventDefault(); close(); }}
      onClick={close}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,.55)", WebkitBackdropFilter: "blur(6px)", backdropFilter: "blur(6px)",
        display: "grid", placeItems: "center", padding: 24,
        animation: "pageEnter .2s var(--ease) both",
      }}
      aria-label="Contact"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="glass"
        style={{ width: "100%", maxWidth: 680, padding: "clamp(28px,3.5vw,44px)", position: "relative" }}
      >
        <button onClick={close} aria-label="Close" style={{
          position: "absolute", top: 18, right: 18, background: "none", border: "none",
          color: "var(--faint)", cursor: "pointer", display: "grid", placeItems: "center",
        }}>
          <X size={20} />
        </button>

        <h2 style={{ fontSize: "clamp(26px,3vw,34px)", fontWeight: 600, letterSpacing: "-.02em", marginBottom: 32 }}>
          Contact
        </h2>

        {/* Email */}
        {email && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
            flexWrap: "wrap", paddingBottom: 26, borderBottom: "1px solid var(--line)" }}>
            <div>
              <div style={rowLabel}>Email</div>
              <div style={rowSub}>{email.handle || email.url.replace(/^mailto:/, "")}</div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <a href={email.url} style={btn}><SquarePen size={16} /> Compose</a>
              <button onClick={copyEmail} style={btn}>
                {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}

        {/* Stay in touch */}
        {others.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
            flexWrap: "wrap", paddingTop: 26 }}>
            <div>
              <div style={rowLabel}>Stay in touch</div>
              <div style={rowSub}>Find me elsewhere on the internet</div>
            </div>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
              {others.map(s => (
                <a key={s.id} href={s.url} target="_blank" rel="me noopener noreferrer" className="contact-social"
                  style={{ display: "flex", alignItems: "center", gap: 7, color: "var(--muted)", fontSize: 13.5, fontWeight: 500, textDecoration: "none" }}>
                  <PlatformIcon platform={s.platform} />
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
