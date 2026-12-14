import { bindings, defineConfig, defineWorker } from "cf/config";

export const DATABASE_ID = "13855ff0-5683-4572-b565-aa8a861f2c44";

export default defineConfig(({ mode }) => ({
  worker: defineWorker({
    name: "onistore",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-13",
    domains: ["www.onistore.store"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      DB: bindings.d1({ name: "onistore-db", id: DATABASE_ID }),
      // Fotos subidas desde el admin y comprobantes de pago
      UPLOADS: bindings.r2({ name: "onistore-uploads" }),
      // En local llega desde .env; en producción se guarda como Secret en el Worker.
      AUTH_SECRET: mode === "development" && bindings.secret(),
    },
  }),
}));
