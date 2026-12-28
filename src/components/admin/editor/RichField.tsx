"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";

const RichEditor = dynamic(() => import("./RichEditor").then(m => m.RichEditor), { ssr: false, loading: () => <div className="rt" aria-busy /> });

/** The writing editor as a form field. Its Markdown is sent along under `name`. */
export function RichField({ name, label, defaultValue = "", placeholder }: { name: string; label: string; defaultValue?: string; placeholder?: string }) {
  const [value, setValue] = useState(defaultValue);
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="rt-field">
      <span className="admin-label">{label}</span>
      <textarea ref={field} name={name} value={value} onChange={() => {}} className="rt-value" tabIndex={-1} aria-hidden />
      <RichEditor label={label} initial={defaultValue} placeholder={placeholder} onChange={(md, uploading) => {
        setValue(md);
        // Blocks saving until the pictures are in, and tells the form something changed.
        field.current?.setCustomValidity(uploading ? "Wait for the picture to finish uploading." : "");
        field.current?.dispatchEvent(new Event("input", { bubbles: true }));
      }} />
    </div>
  );
}
