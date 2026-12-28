export const dynamic = "force-dynamic";
import { ADMIN_PATH, requireAdmin } from "@/lib/auth";
import { WriterLoader } from "../WriterLoader";

export default async function NewThoughtPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAdmin();
  const { type } = await searchParams;
  return <WriterLoader thought={null} type={type === "journal" ? "journal" : "blog"} list={`/${ADMIN_PATH}/thoughts`} />;
}
