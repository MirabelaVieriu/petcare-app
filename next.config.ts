import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    serverExternalPackages: ["awilix", "winston", "winston-daily-rotate-file"],
};

export default nextConfig;
