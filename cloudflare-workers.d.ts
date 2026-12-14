declare module "cloudflare:workers" {
  interface R2Object {
    body: ReadableStream;
    size: number;
    httpEtag: string;
    httpMetadata?: { contentType?: string };
  }
  export const env: {
    DB: ConstructorParameters<typeof import("@prisma/adapter-d1").PrismaD1>[0];
    IMAGES: {
      input(body: ReadableStream): {
        transform(options: { width: number; fit: "scale-down" }): {
          output(options: { format: "image/webp"; quality: number }): Promise<{
            response(init: { headers: Record<string, string> }): Response;
          }>;
        };
      };
    };
    UPLOADS: {
      get(key: string): Promise<R2Object | null>;
      put(key: string, value: Blob, options?: { httpMetadata?: { contentType: string } }): Promise<unknown>;
    };
  };
}

interface CacheStorage {
  default: Cache;
}
