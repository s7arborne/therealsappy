"use client";
import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { toast } from "sonner";
import { EditableImage } from "./ImageView";
import { markdownKit, sameOnPage } from "./markdown-kit";
import { Toolbar } from "./Toolbar";
import { addImages, isUploading } from "./uploads";
import { Textarea } from "../FormField";

export interface RichEditorProps {
  label: string;
  initial?: string;
  placeholder?: string;
  /** Gets the text as Markdown, and whether pictures are still uploading. */
  onChange: (md: string, uploading: boolean) => void;
  /** Hands over the editor, so a title field can move on to it. */
  onReady?: (editor: Editor) => void;
}

const imagesFrom = (data: DataTransfer | null) => [...(data?.files ?? [])].filter(f => f.type.startsWith("image/"));

/** Writing that looks like the published page. It reads and gives back Markdown. */
export function RichEditor({ label, initial = "", placeholder = "Write something…", onChange, onReady }: RichEditorProps) {
  const [source, setSource] = useState<string | null>(null); // set while editing the Markdown itself

  const editor = useEditor({
    extensions: [...markdownKit(EditableImage), Placeholder.configure({ placeholder })],
    content: initial,
    contentType: "markdown",
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "prose-content rt-text", "aria-label": label, role: "textbox", "aria-multiline": "true" },
      handlePaste: (_, event) => {
        const files = imagesFrom(event.clipboardData);
        // Word and web pages add a picture of the text next to the text itself.
        if (!files.length || !editor || event.clipboardData?.getData("text/plain")) return false;
        addImages(editor, files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = moved ? [] : imagesFrom(event.dataTransfer);
        if (!files.length || !editor) return false;
        addImages(editor, files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
    },
    onCreate: ({ editor: e }) => {
      // Raw HTML and the like would be lost here, so such text opens as Markdown.
      if (!sameOnPage(e.getMarkdown(), initial)) setSource(initial);
      // Pictures added before the first tap go after the text, not before it.
      e.commands.setTextSelection(e.state.doc.content.size);
      onReady?.(e);
    },
    onUpdate: ({ editor: e }) => onChange(e.getMarkdown().trim(), isUploading(e)),
  });

  // On a phone the toolbar sits on top of the keyboard.
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const place = () => document.documentElement.style.setProperty("--kb", `${Math.max(0, window.innerHeight - view.height - view.offsetTop)}px`);
    place();
    view.addEventListener("resize", place);
    view.addEventListener("scroll", place);
    return () => { view.removeEventListener("resize", place); view.removeEventListener("scroll", place); document.documentElement.style.removeProperty("--kb"); };
  }, []);

  if (!editor) return <div className="rt" aria-busy />;

  const toRich = () => {
    const md = source ?? "";
    editor.commands.setContent(md, { contentType: "markdown", emitUpdate: false });
    if (sameOnPage(editor.getMarkdown(), md)) { setSource(null); editor.commands.focus(); }
    else toast("This text uses formatting only Markdown can hold, so it stays in Markdown.");
  };

  if (source !== null) return (
    <div className="rt">
      <div className="rt-tools rt-link">
        <span className="admin-note">Editing as Markdown</span>
        <button type="button" className="rt-md" onClick={toRich}>Back to the editor</button>
      </div>
      <Textarea aria-label={label} className="rt-source" value={source} spellCheck={false} onChange={e => { setSource(e.target.value); onChange(e.target.value, false); }} />
    </div>
  );

  return (
    <div className="rt">
      <Toolbar editor={editor} onMarkdown={() => {
        if (isUploading(editor)) toast("Wait for the picture to finish uploading.");
        else setSource(editor.getMarkdown().trim());
      }} />
      <EditorContent editor={editor} />
    </div>
  );
}
