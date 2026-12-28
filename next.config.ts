import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./src/lib/image-hosts";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/top-4", destination: "/watched", permanent: false }];
  },
  images: {
    remotePatterns: IMAGE_HOSTS.map(hostname => ({ protocol: "https" as const, hostname, pathname: "/**" })),
  },
};

export default nextConfig;
