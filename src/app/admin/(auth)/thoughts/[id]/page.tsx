export const dynamic = "force-dynamic";
import { notFound } from "next/navigation";
import { ADMIN_PATH, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { WriterLoader } from "../WriterLoader";

export default async function EditThoughtPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const thought = await db.thought.findUnique({ where: { id: (await params).id } });
  if (!thought) notFound();
  return <WriterLoader key={thought.id} thought={thought} type={thought.type === "journal" ? "journal" : "blog"} list={`/${ADMIN_PATH}/thoughts`} />;
}
