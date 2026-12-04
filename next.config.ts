import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages that use the database and the session are rendered per request,
  // so we keep the default (dynamic) rendering model instead of Cache Components.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // GitHub / Google profile pictures for OAuth users.
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
};

export default nextConfig;
