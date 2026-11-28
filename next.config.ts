import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
  experimental: {
    cpus: 4,
    workerThreads: false,
  },
};

export default nextConfig;
