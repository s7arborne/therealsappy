import { upload } from "@vercel/blob/client";
import type { Media } from "@prisma/client";
import { saveMedia } from "@/lib/actions/media";
import { MAX_PDF_BYTES, MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "@/lib/upload-limits";

const DISPLAY_EDGE = 2000;
const THUMB_EDGE = 800;
const BLUR_EDGE = 16;
const FALLBACK_EDGE = 4000; // iPhones refuse to draw canvases over about 16 megapixels

/** The first frame of an image as a PNG file, so animated previews stay still. */
export async function stillImage(source: Blob): Promise<File> {
  const bitmap = await createImageBitmap(source);
  try { return new File([await render(bitmap, Infinity, "image/png", 1)], "preview.png", { type: "image/png" }); }
  finally { bitmap.close(); }
}

/** Draws the picture at a new size. Going through a canvas also drops EXIF, GPS included. */
async function render(source: ImageBitmap, edge: number, type: string, quality: number): Promise<Blob> {
  const scale = Math.min(1, edge / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't process images.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const encode = (t: string) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, t, quality));
  let blob = await encode(type);
  // Safari can't write WebP and quietly returns a much larger PNG.
  if (blob && type === "image/webp" && blob.type !== type) blob = await encode("image/jpeg");
  if (!blob) throw new Error("This image is too large for the browser to process.");
  return blob;
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function sizeOf(blob: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(blob);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

const cleanName = (name: string) => name.replace(/\.\w+$/, "").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

function checkFile(file: File) {
  if (/^image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name)) {
    throw new Error("HEIC photos can't be read by most browsers. Export it as JPEG, or set iPhone Camera → Formats → Most Compatible.");
  }
  if (!UPLOAD_TYPES.includes(file.type)) throw new Error("Use a JPEG, PNG, WebP, AVIF or GIF image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image too large (max 50 MB).");
}

/** Uploads a PDF as it is and returns its address. */
export async function uploadPdf(file: File, onProgress?: (percent: number) => void): Promise<string> {
  if (file.type !== "application/pdf") throw new Error("Use a PDF file.");
  if (file.size > MAX_PDF_BYTES) throw new Error("This PDF is too large (max 10 MB).");
  const { url } = await upload(`uploads/${cleanName(file.name) || "document"}.pdf`, file, {
    access: "public", contentType: file.type, handleUploadUrl: "/api/admin/upload", onUploadProgress: ({ percentage }) => onProgress?.(Math.round(percentage)),
  });
  return url;
}

/**
 * Uploads a picture and the smaller copies the site shows, straight from the browser to Blob.
 * `onProgress` gets 0 to 100 across all the files.
 */
export async function uploadImage(file: File, onProgress?: (percent: number) => void): Promise<Media> {
  checkFile(file);

  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { throw new Error("This file couldn't be read as an image."); }

  try {
    const animated = file.type === "image/gif"; // re-drawing would keep only the first frame
    const fullType = file.type === "image/jpeg" || file.type === "image/png" ? file.type : "image/webp";
    const full = animated ? file : await render(bitmap, Infinity, fullType, 0.95)
      .catch(() => render(bitmap, FALLBACK_EDGE, fullType, 0.95));
    const { width, height } = await sizeOf(full);
    if (full.size > MAX_UPLOAD_BYTES) throw new Error("Image too large once processed (max 50 MB).");
    const display = animated ? null : await render(bitmap, DISPLAY_EDGE, "image/webp", 0.85);
    const thumb = await render(bitmap, THUMB_EDGE, "image/webp", 0.8);
    const blur = await toDataUrl(await render(bitmap, BLUR_EDGE, "image/webp", 0.5));

    const base = cleanName(file.name) || "image";
    const parts = [{ blob: full, tag: "full" }, { blob: display, tag: "display" }, { blob: thumb, tag: "thumb" }]
      .filter((p): p is { blob: Blob; tag: string } => !!p.blob);
    const total = parts.reduce((n, p) => n + p.blob.size, 0);
    const sent = parts.map(() => 0);

    const uploaded = await Promise.all(parts.map(async ({ blob, tag }, i) => {
      const ext = blob.type.split("/")[1].replace("jpeg", "jpg");
      const { url } = await upload(`uploads/${base}-${tag}.${ext}`, blob, {
        access: "public",
        contentType: blob.type,
        handleUploadUrl: "/api/admin/upload",
        multipart: blob.size > 8 * 1024 * 1024,
        onUploadProgress: ({ loaded }) => {
          sent[i] = loaded;
          onProgress?.(Math.min(99, Math.round((100 * sent.reduce((a, b) => a + b, 0)) / total)));
        },
      });
      return [tag, url] as const;
    }));
    const urls = Object.fromEntries(uploaded);

    const media = await saveMedia({
      url: urls.full, displayUrl: urls.display ?? urls.full, thumbUrl: urls.thumb,
      width, height, blur, bytes: full.size, contentType: full.type, name: file.name.slice(0, 200),
    }).catch(() => { throw new Error("The picture couldn't be saved. Try again in a moment."); });
    onProgress?.(100);
    return media;
  } finally {
    bitmap.close();
  }
}
