import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
        pathname: "/**",
      },
      {
        // Film posters from the Letterboxd feed
        protocol: "https",
        hostname: "a.ltrbxd.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
