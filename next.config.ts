import type { NextConfig } from "next";

const apiProxyTarget = (
  process.env.API_PROXY_TARGET?.trim() || "http://localhost:8000"
).replace(/\/+$/, "");

// Same-origin API proxy keeps Better Auth session cookies first-party on the
// Vercel origin instead of relying on cross-site (third-party) cookies.
//
// IMPORTANT: /products is both a Next.js page route and a backend API route.
// The array rewrite form is applied after filesystem routes, so a page would
// win and API fetches would receive HTML ("unreadable response"). We use
// beforeFiles for /products* only when the request explicitly asks for JSON,
// so browser page navigations still render the Next app.
const jsonAccept = [{ type: "header" as const, key: "accept", value: ".*application/json.*" }];

const apiPrefixes = [
  "api",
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
    return {
      beforeFiles: [
        {
          source: "/products",
          has: jsonAccept,
          destination: `${apiProxyTarget}/products`,
        },
        {
          source: "/products/:path*",
          has: jsonAccept,
          destination: `${apiProxyTarget}/products/:path*`,
        },
      ],
      afterFiles: apiPrefixes.map((prefix) => ({
        source: `/${prefix}/:path*`,
        destination: `${apiProxyTarget}/${prefix}/:path*`,
      })),
      fallback: [],
    };
  },
};

export default nextConfig;
