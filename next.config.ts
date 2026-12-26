import type { NextConfig } from "next";

// https://nextjs.org/docs/advanced-features/security-headers
const ContentSecurityPolicy = `
    default-src 'self' vercel.live;
    script-src 'self' 'unsafe-eval' 'unsafe-inline' cdn.vercel-insights.com vercel.live assets.zeeg.me;
    style-src 'self' 'unsafe-inline' https://vercel.live;
    img-src * blob: data:;
    media-src 'self' 'unsafe-eval' 'unsafe-inline' vercel.live;
    connect-src *;
    font-src 'self';
    frame-src 'self' zeeg.me *.zeeg.me;
`;

const securityHeaders = [
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
  {
    key: "Content-Security-Policy",
    value: ContentSecurityPolicy.replace(/\n/g, ""),
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy
  {
    key: "Referrer-Policy",
    value: "origin-when-cross-origin",
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-DNS-Prefetch-Control
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains; preload",
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Feature-Policy
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "jan-mini.local",
    "jan-mini",
    "192.168.178.171",
    "100.113.201.104",
    "*.ts.net",
  ],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Keep visited and prefetched pages in the client cache so returning
    // to one renders from memory instead of refetching.
    staleTimes: { dynamic: 300, static: 1800 },
  },
  cacheLife: {
    // Live numbers (followers, weight): refresh every 5 minutes.
    metrics: { stale: 300, revalidate: 300, expire: 86400 },
  },
  images: {
    // AVIF first (~20% smaller than WebP), WebP for older browsers.
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/yt",
        destination: "https://www.youtube.com/@janheckercom",
        permanent: true,
      },
      {
        source: "/ig",
        destination: "https://www.instagram.com/hecker.vercel/",
        permanent: true,
      },
      {
        source: "/tt",
        destination: "https://www.tiktok.com/@janhecker",
        permanent: true,
      },
      {
        source: "/gh",
        destination: "https://github.com/hecker",
        permanent: true,
      },
      {
        source: "/li",
        destination: "https://www.linkedin.com/in/janhecker/",
        permanent: true,
      },
      {
        source: "/wa",
        destination: "https://chat.whatsapp.com/LhFGMUMgsylHwZF5Irfh8l",
        permanent: true,
      },
      {
        source: "/br",
        destination: "https://bere.al/janhecker",
        permanent: true,
      },
      {
        source: "/cr",
        destination:
          "https://link.clashroyale.com/invite/friend/de?tag=2YJCG20LL&token=8myh8tjx&platform=iOS",
        permanent: true,
      },
      {
        source: "/pp",
        destination: "https://paypal.me/llllllllllllllllllI",
        permanent: true,
      },
      {
        source: "/threads",
        destination: "https://www.threads.net/@hecker.vercel",
        permanent: true,
      },
      {
        source: "/okr",
        destination:
          "https://heckervc.notion.site/OKRs-Acme-a3fb132aa1ee401eb52642e7507d87e6?pvs=4",
        permanent: false,
      },
      {
        source: "/zfellows",
        destination: "https://youtu.be/MM6nNRW9lEY",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
