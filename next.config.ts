import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // output: 'export', // Commented out for development
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  // إعدادات Electron
  // assetPrefix: './', // Commented out for development
};

export default nextConfig;
