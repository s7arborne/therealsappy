import { requireAdmin, ADMIN_PATH } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { Toaster } from "@/components/ui/sonner";
import { LogOut, Home } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { robots: "noindex,nofollow" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <AdminFrame basePath={ADMIN_PATH} footer={
      <>
        <Link href="/" target="_blank" rel="noopener" className="admin-nav-link" style={{ marginBottom: 10 }}>
          <Home size={17} />
          View site
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="admin-signout">
            <LogOut size={16} />
            Sign out
          </button>
        </form>
      </>
    }>
      {children}
      <Toaster />
    </AdminFrame>
  );
}
