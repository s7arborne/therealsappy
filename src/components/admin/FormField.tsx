"use client";
import { createContext, useContext, useId, useState } from "react";
import { starsText } from "@/lib/stars";
import type { ComponentProps, InputHTMLAttributes, SelectHTMLAttributes } from "react";

const fieldStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 10,
  background: "var(--glass)", border: "1px solid var(--glass-bd)",
  color: "var(--fg)", fontSize: 14, outline: "none",
};

interface FieldWrapProps { label: string; error?: string; children: React.ReactNode; }

// Links a label to the field inside it.
const FieldId = createContext<string | undefined>(undefined);

export function FieldWrap({ label, error, children }: FieldWrapProps) {
  const id = useId();
  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor={id} style={{ fontSize: 13, color: "var(--muted)", display: "block", marginBottom: 6 }}>{label}</label>
      <FieldId value={id}>{children}</FieldId>
      {error && <p style={{ fontSize: 12, color: "var(--accent)", marginTop: 4 }}>{error}</p>}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const id = useContext(FieldId);
  return <input id={id} {...props} className={`admin-field ${className ?? ""}`} style={{ ...fieldStyle, ...props.style }} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  const id = useContext(FieldId);
  return <textarea id={id} {...props} className={`admin-field ${className ?? ""}`} style={{ ...fieldStyle, minHeight: 120, resize: "vertical", ...props.style }} />;
}

export function Select({ children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useContext(FieldId);
  return (
    <select id={id} {...props} className={`admin-field ${className ?? ""}`} style={{ ...fieldStyle, cursor: "pointer", ...props.style }}>
      {children}
    </select>
  );
}

/** Half-star ratings, stored as 1 to 10. Read it back with `starsValue`. */
export function StarsSelect({ name, defaultValue }: { name: string; defaultValue?: number | null }) {
  return (
    <Select name={name} defaultValue={defaultValue ?? ""}>
      <option value="">No rating</option>
      {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{starsText(n)} ({n / 2})</option>)}
    </Select>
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
