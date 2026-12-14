import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Título y canónica siempre dentro de <head>: por streaming quedan en el <body>
  // hasta que corre el JavaScript.
  htmlLimitedBots: /.*/,
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
