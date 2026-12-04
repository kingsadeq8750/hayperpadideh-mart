import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    cacheComponents: true,
    partialPrefetching: true,
  },
};

export default nextConfig;
