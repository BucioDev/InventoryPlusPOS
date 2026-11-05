import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images:{
    unoptimized:true,
    remotePatterns:[
      {
        protocol: "https",
        hostname: "utfs.io",
        port:"",
      }
    ]
  }
};

export default nextConfig;
