import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const workspaceRoot = path.dirname(fileURLToPath(import.meta.url));
const servitorBlogPath = "/blogg/hva-er-lonnen-til-en-servitor";
const isProduction = process.env.NODE_ENV === "production";

const contentSecurityPolicy = [
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  ...(isProduction ? ["upgrade-insecure-requests"] : []),
].join("; ");

// Uverifisert kandidat: behold Report-Only til nettverk og brukerflyter er gjennomgått.
// frame-src styrer rammer vi laster; frame-ancestors styrer hvem som kan ramme inn oss.
const reportOnlyContentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://clickiocmp.com https://cdn.clickiocdn.com https://s.clickiocdn.com https://www.googletagmanager.com https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline' https://cdn.clickiocdn.com",
  "img-src 'self' data: blob: https://cdn.clickiocdn.com https://s.clickiocdn.com https://www.googletagmanager.com https://*.google-analytics.com",
  "connect-src 'self' https://clickiocmp.com https://cdn.clickiocdn.com https://s.clickiocdn.com https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com https://vitals.vercel-insights.com",
  "font-src 'self' data:",
  "frame-src 'self'",
].join("; ");

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx"],
  reactStrictMode: true,
  staticPageGenerationTimeout: 180,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          ...(isProduction
            ? [{ key: "Content-Security-Policy-Report-Only", value: reportOnlyContentSecurityPolicy }]
            : []),
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/blogg/postbud-lonn",
        destination: "/blogg/hva-tjener-et-postbud",
        permanent: true,
      },
      {
        source: "/blogg/geolog-lonn",
        destination: "/blogg/hva-tjener-en-geolog",
        permanent: true,
      },
      {
        source: "/minstelonn-elektriker",
        destination: "/minstelonn/minstelonn-elektriker",
        permanent: true,
      },
      {
        source: "/minstelonn-renholder",
        destination: "/minstelonn/minstelonn-renholder",
        permanent: true,
      },
      {
        source: "/minstelonn-butikkmedarbeider",
        destination: "/minstelonn/minstelonn-butikkmedarbeider",
        permanent: true,
      },
      {
        source: "/kalkulatorer",
        destination: "/verktoy",
        permanent: true,
      },
      {
        source: "/ressurser",
        destination: "/verktoy",
        permanent: true,
      },
      {
        source: "/yrkesfamilier",
        destination: "/yrker",
        permanent: true,
      },
      {
        source: "/yrkesfamilie/:slug",
        destination: "/yrker",
        permanent: true,
      },
      {
        source: "/yrkesomrader",
        destination: "/yrker",
        permanent: true,
      },
      {
        source: "/yrkesomrade/:slug",
        destination: "/yrker",
        permanent: true,
      },
      {
        source: "/timelonn",
        destination: "/yrker",
        permanent: true,
      },
      {
        source: "/timelonn/:slug-timelonn",
        destination: "/yrke/:slug-lonn",
        permanent: true,
      },
      {
        source: "/lonnsvekst-:slug",
        destination: "/yrke/:slug-lonn",
        permanent: true,
      },
      {
        source: "/lonnsvekst/yrke/:slug",
        destination: "/yrke/:slug-lonn",
        permanent: true,
      },
      {
        source: "/blogg/hva-er-lonnen-til-en-servitør",
        destination: servitorBlogPath,
        permanent: true,
      },
      {
        source: "/blogg/hva-er-lønnen-til-en-servitor",
        destination: servitorBlogPath,
        permanent: true,
      },
      {
        source: "/blogg/hva-er-lønnen-til-en-servitør",
        destination: servitorBlogPath,
        permanent: true,
      },
      {
        source: "/blogg/hva-er-lonnen-til-en-servtior",
        destination: servitorBlogPath,
        permanent: true,
      },
      {
        source: "/blogg/hva-er-lønnen-til-en-servtiør",
        destination: servitorBlogPath,
        permanent: true,
      },
    ];
  },
  turbopack: {
    root: workspaceRoot,
  },
};

export default nextConfig;
