"use server";
import { head } from "@vercel/blob";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const MediaSchema = z.object({
  url: z.url(),
  displayUrl: z.url(),
  thumbUrl: z.url(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  blur: z.string().max(5000).regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/),
  bytes: z.number().int().nonnegative(),
  contentType: z.string().max(50),
  name: z.string().max(200),
});

export async function saveMedia(input: z.infer<typeof MediaSchema>) {
  await requireAdmin();
  const data = MediaSchema.parse(input);
  // Throws unless each file really is in this site's own store.
  await Promise.all([...new Set([data.url, data.displayUrl, data.thumbUrl])].map(u => head(u)));
  return db.media.create({ data });
}
