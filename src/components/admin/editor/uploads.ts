import type { Editor } from "@tiptap/core";
import { toast } from "sonner";
import { uploadImage } from "@/lib/upload-client";

interface Upload { preview: string; percent: number; }

// Pictures on their way, by the id their placeholder carries.
const uploads = new Map<string, Upload>();
const listeners = new Set<() => void>();
let nextId = 0;

const set = (id: string, upload: Upload | null) => {
  if (upload) uploads.set(id, upload);
  else { URL.revokeObjectURL(uploads.get(id)?.preview ?? ""); uploads.delete(id); }
  listeners.forEach(l => l());
};

export const subscribeUploads = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getUpload = (id: string | null) => (id ? uploads.get(id) : undefined);

export function isUploading(editor: Editor): boolean {
  let found = false;
  editor.state.doc.descendants(node => { if (!node.attrs.src && uploads.has(node.attrs.uploadId)) found = true; return !found; });
  return found;
}

/** Fills in or removes the placeholder where it is now, since writing goes on during an upload. */
function finish(editor: Editor, id: string, src: string | null) {
  if (editor.isDestroyed) return;
  editor.state.doc.descendants((node, pos) => {
    if (node.attrs.uploadId !== id) return;
    const { tr } = editor.state;
    if (src) tr.setNodeMarkup(pos, undefined, { ...node.attrs, src, uploadId: null });
    else tr.delete(pos, pos + node.nodeSize);
    editor.view.dispatch(tr.setMeta("addToHistory", false));
    return false;
  });
}

/** Puts pictures into the text right away and uploads them behind the scenes. */
export function addImages(editor: Editor, files: File[], at?: number) {
  const queue = files.map(file => ({ file, id: `upload-${nextId++}` }));
  if (!queue.length) return;
  queue.forEach(({ file, id }) => set(id, { preview: URL.createObjectURL(file), percent: 0 }));
  const nodes = queue.map(({ id }) => ({ type: "image", attrs: { src: "", uploadId: id } }));
  const { $to } = editor.state.selection;
  // At the end of a paragraph they go after it, instead of splitting off an empty one.
  const place = at ?? ($to.parent.isTextblock && $to.parent.content.size && $to.parentOffset === $to.parent.content.size ? $to.after() : $to.pos);
  editor.commands.insertContentAt(place, nodes);
  // Writing goes on below the last picture.
  editor.state.doc.descendants((node, pos) => {
    if (node.attrs.uploadId === queue.at(-1)!.id) editor.commands.focus(pos + node.nodeSize);
  });

  void (async () => {
    // One at a time keeps memory low on phones.
    for (const { file, id } of queue) {
      try {
        const media = await uploadImage(file, percent => set(id, { preview: getUpload(id)!.preview, percent }));
        finish(editor, id, media.displayUrl);
      } catch (e) {
        finish(editor, id, null);
        toast.error(e instanceof Error ? e.message : "Upload failed");
      } finally { set(id, null); }
    }
  })();
}
