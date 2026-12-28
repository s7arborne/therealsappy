"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";

/** Renders the editor's preview exactly like the public page does. */
export async function previewMarkdown(md: string): Promise<string> {
  await requireAdmin();
  return renderMarkdown(z.string().max(200_000).parse(md));
}
