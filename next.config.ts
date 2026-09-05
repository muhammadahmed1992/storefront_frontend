import type { NextConfig } from "next";

function getApiOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/api\/?$/, "") ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

/** Allow next/image to optimize media served from the NestJS API origin. */
function buildApiRemotePatterns(): NonNullable<
  NextConfig["images"]
>["remotePatterns"] {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [];

  try {
    const origin = new URL(getApiOrigin());
    const protocol = origin.protocol.replace(":", "") as "http" | "https";
    patterns.push({
      protocol,
      hostname: origin.hostname,
      ...(origin.port ? { port: origin.port } : {}),
      pathname: "/**",
    });
  } catch {
    patterns.push({
      protocol: "http",
      hostname: "localhost",
      port: "3000",
      pathname: "/**",
    });
  }

  // Common local dev alias when API origin uses localhost.
  patterns.push({
    protocol: "http",
    hostname: "127.0.0.1",
    port: "3000",
    pathname: "/**",
  });

  // Catalog seed data may reference third-party CDNs (e.g. derma.pk).
  patterns.push(
    { protocol: "https", hostname: "**", pathname: "/**" },
    { protocol: "http", hostname: "**", pathname: "/**" }
  );

  return patterns;
}

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: buildApiRemotePatterns(),
  },
  async rewrites() {
    const apiOrigin = getApiOrigin();
    return [
      {
        source: "/uploads/:path*",
        destination: `${apiOrigin}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
