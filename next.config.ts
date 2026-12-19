import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  // Admin calendar flyers upload through a Server Action, which Next caps at 1 MB
  // by default (a 1.7 MB flyer failed with a 413). Vercel rejects request bodies
  // over 4.5 MB, so stay under that.
  experimental: {
    serverActions: { bodySizeLimit: '4mb' },
  },
  // The API changelog page reads docs/API-CHANGELOG.md at request time — make
  // sure the file ships with the serverless bundle.
  outputFileTracingIncludes: {
    '/api-docs/changelog': ['./docs/API-CHANGELOG.md'],
    // Share cards draw with the brand fonts and logo read from disk
    '/api/share-card': ['./src/assets/share-fonts/**', './public/wavewarz-logo.png'],
  },
  // Heavy media for the redesigned wavewarz.com pages (games, DJ Wavy model, Wave ID loop) is served from
  // /ww/ on this site so it is not stored in or served by wavewarz.com. Public static files, read by another origin.
  async headers() {
    return [
      {
        source: "/ww/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
  // The four pages wavewarz.info serves for the redesigned site (Getting started, Guides, Build your own arena, the share card).
  // They are static pages in public/ww/pages/, made by tools/make-info-pages.py in the redesign folder. See docs/WW-INFO-PAGES.md.
  async rewrites() {
    return [
      { source: "/tutorials", destination: "/ww/pages/tutorials.html" },
      { source: "/onboarding", destination: "/ww/pages/onboarding.html" },
      { source: "/arena", destination: "/ww/pages/arena.html" },
      { source: "/share-module", destination: "/ww/pages/share-module.html" },
      { source: "/donate-to-wavewarz", destination: "/ww/pages/donate.html" },
    ];
  },
  async redirects() {
    return [
      { source: "/events", destination: "/benefits", permanent: true },
      // WavID cards print https://wavewarz.info/wavid/card/<audiusHandle>, and
      // the studio's scanner lives at /wavid/scan. Quan's studio build is a
      // static app that reads those routes from the URL hash, so send the real
      // paths there (temporary on purpose: swap for native pages later).
      { source: "/wavid/scan", destination: "/wavid-studio/index.html#/wavid/scan", permanent: false },
      { source: "/wavid/card/:handle", destination: "/wavid-studio/index.html#/wavid/card/:handle", permanent: false },
    ];
  },
};

export default nextConfig;
