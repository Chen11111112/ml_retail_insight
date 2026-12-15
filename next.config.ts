import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 是原生套件，只在伺服器端執行，不要讓 Next.js 打包它
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
