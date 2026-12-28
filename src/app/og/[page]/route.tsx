import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSiteSettings } from "@/lib/content";
import { PAGES, type PageKey } from "@/lib/seo";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PAGES).map(page => ({ page }));
}

/** The picture shown when a list page is shared. It uses the dark theme's colours, as CSS variables don't work here. */
export async function GET(_: Request, { params }: { params: Promise<{ page: string }> }) {
  const page = PAGES[(await params).page as PageKey];
  if (!page) return new Response("Not found", { status: 404 });
  const [settings, regular, semibold, script] = await Promise.all([
    getSiteSettings(),
    readFile(join(process.cwd(), "src/assets/fonts/hanken-grotesk-latin-400-normal.woff")),
    readFile(join(process.cwd(), "src/assets/fonts/hanken-grotesk-latin-600-normal.woff")),
    readFile(join(process.cwd(), "src/assets/fonts/caveat-latin-600-normal.woff")),
  ]);

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", padding: 28, background: "linear-gradient(180deg, #240e0d, #0e0504)", fontFamily: "Hanken" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "52px 64px 60px", borderRadius: 28, border: "2px solid rgba(255,255,255,0.09)", background: "#0e0e11" }}>
        <div style={{ fontFamily: "Caveat", fontSize: 58, color: "#ededed" }}>{settings?.logoText ?? "Sappy"}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 136, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1, color: "#ededed" }}>
            {page.title}<span style={{ color: "#ff453a" }}>.</span>
          </div>
          <div style={{ marginTop: 28, fontSize: 36, color: "#7d7d82" }}>{page.description}</div>
        </div>
      </div>
    </div>,
    {
      width: 1200, height: 630,
      fonts: [
        { name: "Hanken", data: regular, weight: 400 },
        { name: "Hanken", data: semibold, weight: 600 },
        { name: "Caveat", data: script, weight: 600 },
      ],
    },
  );
}
