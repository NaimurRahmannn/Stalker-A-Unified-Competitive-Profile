import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image sets this to get a small, self-contained server.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
};

export default nextConfig;
