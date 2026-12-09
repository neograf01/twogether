import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  // El paquete carga sus catálogos JSON desde disco en el servidor.
  serverExternalPackages: ["@countrystatecity/countries"],
};

export default nextConfig;
