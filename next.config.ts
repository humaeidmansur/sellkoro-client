import type { NextConfig } from "next";

const apiProxyTarget = (
  process.env.API_PROXY_TARGET?.trim() || "http://localhost:8000"
).replace(/\/+$/, "");

// Same-origin API proxy keeps Better Auth session cookies first-party on the
// Vercel origin instead of relying on cross-site (third-party) cookies.
const apiPrefixes = [
  "api",
  "products",
  "categories",
  "orders",
  "seller",
  "seller-applications",
  "payments",
  "reviews",
  "uploads",
  "admin",
  "ai",
  "health",
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return apiPrefixes.map((prefix) => ({
      source: `/${prefix}/:path*`,
      destination: `${apiProxyTarget}/${prefix}/:path*`,
    }));
  },
};

export default nextConfig;
