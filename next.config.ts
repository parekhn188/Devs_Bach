import type { NextConfig } from "next";

const pages = process.env.GITHUB_PAGES === "1";
const basePath = pages ? "/Devs_Bach" : "";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.2.12"],
  output: pages ? "export" : undefined,
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: pages,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  images: {
    unoptimized: pages,
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
