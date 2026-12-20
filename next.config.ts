import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false, // don't advertise the framework
  // Standard security headers for every response. Deliberately no strict Content-Security-Policy (it can break
  // Next's own scripts and future ad networks) and no HSTS (Vercel already sends it for its domains).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" }, // never guess a file's type
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // other sites only see our origin
          { key: "X-Frame-Options", value: "DENY" }, // nobody may embed the site in a frame (clickjacking)
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }, // modern equivalent of the line above
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" }, // features the site never uses
        ],
      },
    ];
  },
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
