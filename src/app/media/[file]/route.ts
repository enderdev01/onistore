import { env } from "cloudflare:workers";
import { PHOTO_WIDTHS } from "@/lib/photo-widths";

// El nombre del archivo es un UUID y nunca se reescribe: se puede cachear para siempre.
const HEADERS = { "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" };

/** Fotos subidas desde el admin y comprobantes de pago. `?w=` las devuelve en WebP a ese ancho. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const width = Number(new URL(req.url).searchParams.get("w"));

  const object = await env.UPLOADS.get(file);
  if (!object) return new Response("No encontrado", { status: 404 });
  const type = object.httpMetadata?.contentType ?? "application/octet-stream";
  const original = () =>
    new Response(object.body, { headers: { ...HEADERS, "Content-Type": type, "Content-Length": String(object.size) } });

  // Los GIF van tal cual para no perder la animación.
  if (!PHOTO_WIDTHS.includes(width) || type === "image/gif") return original();

  const key = new URL(`/media/${file}?w=${width}`, req.url).href;
  const cached = await caches.default.match(key);
  if (cached) return cached;

  try {
    const image = await env.IMAGES.input(object.body)
      .transform({ width, fit: "scale-down" })
      .output({ format: "image/webp", quality: 75 });
    const response = image.response({ headers: HEADERS });
    await caches.default.put(key, response.clone());
    return response;
  } catch (e) {
    console.error("[media] no se pudo redimensionar", file, e);
    return Response.redirect(new URL(`/media/${file}`, req.url), 302);
  }
}
