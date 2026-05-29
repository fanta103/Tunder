import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'z-cdn-media.chatglm.cn' },
      { protocol: 'https', hostname: 'makerworld.bblmw.com' },
    ],
  },
};

export default nextConfig;
