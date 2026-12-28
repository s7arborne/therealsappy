import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./src/lib/image-hosts";

const nextConfig: NextConfig = {
  // Spotify only sends people back to 127.0.0.1, not localhost, so local admin has to work there too.
  allowedDevOrigins: ["127.0.0.1"],
  async redirects() {
    return [{ source: "/top-4", destination: "/watched", permanent: false }];
  },
  images: {
    // Uploads and posters get a new address when they change, so resized copies can be kept for a month.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: IMAGE_HOSTS.map(hostname => ({ protocol: "https" as const, hostname, pathname: "/**" })),
  },
};

export default nextConfig;
