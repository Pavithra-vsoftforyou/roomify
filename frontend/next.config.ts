import type { NextConfig } from "next";

/** The API's origin, from the same setting the server-side fetches use. */
const apiOrigin = new URL(process.env.API_BASE_URL ?? "http://127.0.0.1:4000/api/v1").origin;

const nextConfig: NextConfig = {
  /** Uploaded hotel photos live on the API server; the browser loads them from this origin. */
  async rewrites() {
    return [{ source: "/uploads/:path*", destination: `${apiOrigin}/uploads/:path*` }];
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
