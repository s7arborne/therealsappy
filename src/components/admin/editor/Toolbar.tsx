"use client";
import { useRef, useState } from "react";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import {
  Bold, Check, Code, Ellipsis, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, SquareCode, Strikethrough, Undo2, Unlink, X,
  type LucideIcon,
} from "lucide-react";
import { UPLOAD_TYPES } from "@/lib/upload-limits";
import { addImages } from "./uploads";

function Tool({ label, Icon, on, onClick, disabled }: { label: string; Icon: LucideIcon; on?: boolean; onClick: () => void; disabled?: boolean }) {
  // Holding back mousedown keeps the selection, and the phone's keyboard, where they are.
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={on} disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={onClick}>
      <Icon size={18} strokeWidth={1.8} aria-hidden />
    </button>
  );
}

export function Toolbar({ editor, onMarkdown }: { editor: Editor; onMarkdown: () => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const [more, setMore] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const is = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), bold: e.isActive("bold"), italic: e.isActive("italic"),
      strike: e.isActive("strike"), code: e.isActive("code"), link: e.isActive("link"), quote: e.isActive("blockquote"), list: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"), block: e.isActive("codeBlock"), undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();

  const applyLink = () => {
    const typed = (link ?? "").trim();
    setLink(null);
    if (!typed) { run().extendMarkRange("link").unsetLink().run(); return; }
    const href = /^(https?:|mailto:|\/|#)/i.test(typed) ? typed : typed.includes("@") && !typed.includes("/") ? `mailto:${typed}` : `https://${typed}`;
    const { empty, from } = editor.state.selection;
    if (empty && !is.link) run().insertContentAt(from, { type: "text", text: typed, marks: [{ type: "link", attrs: { href } }] }).setTextSelection(from + typed.length).unsetMark("link").run();
    else {
      run().extendMarkRange("link").setLink({ href }).run();
      // What is typed next isn't part of the link.
      run().setTextSelection(editor.state.selection.to).unsetMark("link").run();
    }
  };

  if (link !== null) return (
    <div className="rt-tools rt-link">
      <input autoFocus value={link} onChange={e => setLink(e.target.value)} aria-label="Link address" placeholder="Paste or type a link" inputMode="url" autoCapitalize="off" autoCorrect="off"
        onKeyDown={e => {
          if (e.key === "Enter") { e.preventDefault(); applyLink(); }
          if (e.key === "Escape") { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setLink(null); run().run(); }
        }} />
      <Tool label="Apply link" Icon={Check} onClick={applyLink} />
      {is.link && <Tool label="Remove link" Icon={Unlink} onClick={() => { setLink(null); run().extendMarkRange("link").unsetLink().run(); }} />}
      <Tool label="Cancel" Icon={X} onClick={() => { setLink(null); run().run(); }} />
    </div>
  );

  return (
    <div className={`rt-tools${more ? " more" : ""}`} role="toolbar" aria-label="Formatting">
      <div>
        <Tool label="Heading" Icon={Heading2} on={is.h2} onClick={() => run().toggleHeading({ level: 2 }).run()} />
        <Tool label="Bold" Icon={Bold} on={is.bold} onClick={() => run().toggleBold().run()} />
        <Tool label="Italic" Icon={Italic} on={is.italic} onClick={() => run().toggleItalic().run()} />
        <Tool label="Link" Icon={Link2} on={is.link} onClick={() => setLink(editor.getAttributes("link").href ?? "")} />
        <Tool label="Add images" Icon={ImagePlus} onClick={() => picker.current?.click()} />
        <Tool label="Quote" Icon={Quote} on={is.quote} onClick={() => run().toggleBlockquote().run()} />
        <Tool label="List" Icon={List} on={is.list} onClick={() => run().toggleBulletList().run()} />
        <span className="rt-more"><Tool label="More tools" Icon={Ellipsis} on={more} onClick={() => setMore(m => !m)} /></span>
      </div>
      <div className="rt-extra">
        <Tool label="Numbered list" Icon={ListOrdered} on={is.ordered} onClick={() => run().toggleOrderedList().run()} />
        <Tool label="Small heading" Icon={Heading3} on={is.h3} onClick={() => run().toggleHeading({ level: 3 }).run()} />
        <Tool label="Strikethrough" Icon={Strikethrough} on={is.strike} onClick={() => run().toggleStrike().run()} />
        <Tool label="Code" Icon={Code} on={is.code} onClick={() => run().toggleCode().run()} />
        <Tool label="Code block" Icon={SquareCode} on={is.block} onClick={() => run().toggleCodeBlock().run()} />
        <Tool label="Divider" Icon={Minus} onClick={() => run().setHorizontalRule().run()} />
        <Tool label="Undo" Icon={Undo2} disabled={!is.undo} onClick={() => run().undo().run()} />
        <Tool label="Redo" Icon={Redo2} disabled={!is.redo} onClick={() => run().redo().run()} />
        <button type="button" className="rt-md" title="Edit as Markdown" aria-label="Edit as Markdown" onClick={onMarkdown}>MD</button>
      </div>
      <input ref={picker} type="file" accept={UPLOAD_TYPES.join(",")} multiple hidden onInput={e => e.stopPropagation()}
        onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ""; addImages(editor, files); }} />
    </div>
  );
}
