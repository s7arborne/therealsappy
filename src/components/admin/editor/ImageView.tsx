"use client";
import { useState, useSyncExternalStore } from "react";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { Trash2 } from "lucide-react";
import { PostImage } from "./markdown-kit";
import { getUpload, subscribeUploads } from "./uploads";

function ImageView({ node, updateAttributes, deleteNode, selected, editor, getPos }: ReactNodeViewProps) {
  const { src, alt, title, uploadId } = node.attrs as { src: string; alt: string | null; title: string | null; uploadId: string | null };
  const upload = useSyncExternalStore(subscribeUploads, () => getUpload(uploadId), () => undefined);
  const [describing, setDescribing] = useState(false);
  const shown = src || upload?.preview;

  // Enter in the caption goes on to the text below.
  const leave = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const pos = getPos();
    if (pos !== undefined) editor.chain().focus(pos + node.nodeSize).run();
  };

  return (
    <NodeViewWrapper as="figure" className={`post-image${selected ? " selected" : ""}`} contentEditable={false}>
      <div className="post-image-frame" data-drag-handle>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shown ? <img src={shown} alt={alt ?? ""} draggable={false} /> : <p className="admin-note">This picture didn&apos;t finish uploading.</p>}
        {upload && <span className="post-image-progress" role="status">Uploading {upload.percent}%</span>}
        <span className="post-image-tools">
          <button type="button" aria-pressed={describing} onClick={() => setDescribing(d => !d)}>{alt ? "Alt ✓" : "Alt"}</button>
          <button type="button" aria-label="Remove picture" onClick={deleteNode}><Trash2 size={15} aria-hidden /></button>
        </span>
      </div>
      {describing && (
        <input value={alt ?? ""} onChange={e => updateAttributes({ alt: e.target.value })} onKeyDown={leave} autoFocus
          aria-label="Description for people who can't see it" placeholder="Describe it for people who can't see it" />
      )}
      <input value={title ?? ""} onChange={e => updateAttributes({ title: e.target.value })} onKeyDown={leave}
        className="post-image-caption" aria-label="Caption" placeholder="Add a caption" />
    </NodeViewWrapper>
  );
}

export const EditableImage = PostImage.extend({ addNodeView() { return ReactNodeViewRenderer(ImageView); } });
