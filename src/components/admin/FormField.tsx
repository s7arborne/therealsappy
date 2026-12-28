"use client";
import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { Star, X } from "lucide-react";
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const fieldStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 10,
  background: "var(--glass)", border: "1px solid var(--glass-bd)",
  color: "var(--fg)", fontSize: 14, outline: "none",
};

interface FieldWrapProps {
  label: string;
  error?: string;
  /** Shares a row with another field when there is room. */
  half?: boolean;
  children: React.ReactNode;
}

// Links a label to the field inside it.
const FieldId = createContext<string | undefined>(undefined);

export function FieldWrap({ label, error, half, children }: FieldWrapProps) {
  const id = useId();
  return (
    <div className={half ? "admin-half" : undefined} style={{ marginBottom: 16 }}>
      <label htmlFor={id} className="admin-label">{label}</label>
      <FieldId value={id}>{children}</FieldId>
      {error && <p style={{ fontSize: 12, color: "var(--accent)", marginTop: 4 }}>{error}</p>}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const id = useContext(FieldId);
  return <input id={id} {...props} className={`admin-field ${className ?? ""}`} style={{ ...fieldStyle, ...props.style }} />;
}

/** Grows with what is typed, so it never scrolls inside itself. */
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useContext(FieldId);
  const ref = useRef<HTMLTextAreaElement>(null);
  const grow = () => {
    const el = ref.current;
    if (!el || CSS.supports("field-sizing", "content")) return; // the browser does it
    el.style.height = "auto";
    if (el.scrollHeight) el.style.height = `${el.scrollHeight + 2}px`;
  };
  useLayoutEffect(grow);
  return <textarea id={id} {...props} ref={ref} onInput={grow} className={`admin-field admin-grow ${className ?? ""}`}
    style={className?.startsWith("writer-") ? props.style : { ...fieldStyle, minHeight: 84, ...props.style }} />;
}

export function Select({ children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useContext(FieldId);
  return (
    <select id={id} {...props} className={`admin-field ${className ?? ""}`} style={{ ...fieldStyle, cursor: "pointer", ...props.style }}>
      {children}
    </select>
  );
}

/** Half-star ratings, stored as 1 to 10: tap, drag or use the arrow keys. Read it back with `starsValue`. */
export function StarsSelect({ name, defaultValue }: { name: string; defaultValue?: number | null }) {
  const id = useContext(FieldId);
  const [stars, setStars] = useState(defaultValue ?? 0);
  const row = (fill: string) => [1, 2, 3, 4, 5].map(n => <Star key={n} fill={fill} strokeWidth={1.5} aria-hidden />);
  return (
    <div className="stars-input">
      <span className="stars-row">
        <span>{row("none")}</span>
        <span className="on" style={{ clipPath: `inset(0 ${100 - stars * 10}% 0 0)` }}>{row("currentColor")}</span>
        <input id={id} type="range" name={name} min={0} max={10} step={1} value={stars} onChange={e => setStars(Number(e.target.value))}
          aria-valuetext={stars ? `${stars / 2} out of 5 stars` : "No rating"} />
      </span>
      <small>{stars ? stars / 2 : "–"}</small>
      {stars > 0 && <button type="button" className="admin-icon-btn" aria-label="Clear rating" onClick={() => setStars(0)}><X size={15} /></button>}
    </div>
  );
}

export const starsValue = (fd: FormData, name: string) => Number(fd.get(name)) || null;

/**
 * A self-contained toggle switch that submits with the form via its own
 * `name` (value "on" when checked), so the parent form can read it with
 * `FormData.get(name) === "on"`. Remounting the dialog resets it from
 * `defaultChecked`.
 */
export function ToggleField({ name, label, defaultChecked = false }: { name: string; label: string; defaultChecked?: boolean }) {
  const [on, setOn] = useState(defaultChecked);
  return (
    <label className="admin-toggle">
      <input type="checkbox" name={name} checked={on} onChange={e => setOn(e.target.checked)} />
      <span className="admin-toggle-track"><span className="admin-toggle-thumb" /></span>
      <span className="admin-toggle-label">{label}</span>
    </label>
  );
}

export function SubmitButton({ label = "Save", loading = false }: { label?: string; loading?: boolean }) {
  return (
    <button type="submit" className="admin-btn-primary" disabled={loading} style={{ padding: "10px 24px", fontSize: 14 }}>
      {loading ? "Saving…" : label}
    </button>
  );
}

/** The end of a form. It stays in view, so saving never needs a scroll. */
export function SaveBar({ children, ...button }: { children?: React.ReactNode; label?: string; loading?: boolean }) {
  return <div className="admin-save">{children}<SubmitButton {...button} /></div>;
}
