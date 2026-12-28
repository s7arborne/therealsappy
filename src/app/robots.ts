import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const ADMIN_PATH = process.env.ADMIN_PATH ?? "admin";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: [`/${ADMIN_PATH}/`] },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
