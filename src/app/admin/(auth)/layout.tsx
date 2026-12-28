import { requireAdmin, ADMIN_PATH } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { Toaster } from "@/components/ui/sonner";
import { LogOut, Home } from "lucide-react";
import Link from "next/link";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { robots: "noindex,nofollow" };
// The page shrinks above the phone's keyboard, so bars at the bottom stay in reach.
export const viewport: Viewport = { interactiveWidget: "resizes-content", viewportFit: "cover" };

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
      <Toaster position="bottom-center" mobileOffset={{ bottom: "calc(78px + var(--kb, 0px) + env(safe-area-inset-bottom))" }} />
    </AdminFrame>
  );
}
