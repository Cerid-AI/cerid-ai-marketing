import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  turbopack: {},
  // Local agents/browsers often hit 127.0.0.1 while Next binds "localhost".
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Released desktop builds link to /pro. Keep the redirect. /pricing no
  // longer sells anything; it carries the same note as /contact. Permanent,
  // because clients already cached the old 308.
  async redirects() {
    return [{ source: "/pro", destination: "/pricing", permanent: true }];
  },
};

export default withSentryConfig(nextConfig, {
  org: "cerid-ai",
  project: "cerid-ai-marketing",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  tunnelRoute: "/monitoring",
  silent: !process.env.CI,
});
