import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // puppeteer-core 和 @sparticuz/chromium 不能被 webpack 打包
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
};

export default nextConfig;
