import { NextResponse } from "next/server";
import { env } from "cloudflare:workers";
import { prisma } from "@/lib/prisma";

const MAX = 6 * 1024 * 1024; // 6MB
const OK = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Se guarda en el bucket R2 (binding UPLOADS) y se sirve desde /media/<archivo>.
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  const orderId = form.get("orderId");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
  }
  if (!OK.includes(file.type)) {
    return NextResponse.json({ error: "Formato no permitido (usa JPG, PNG o WEBP)" }, { status: 400 });
  }
  if (file.size > MAX) {
    return NextResponse.json({ error: "Imagen muy pesada (máx 6MB)" }, { status: 400 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const url = `/media/${filename}`;

  try {
    await env.UPLOADS.put(filename, file, { httpMetadata: { contentType: file.type } });
  } catch (e) {
    console.error("[upload] R2 put failed", e);
    return NextResponse.json({ error: "No se pudo subir la imagen. Revisa la configuración de almacenamiento." }, { status: 500 });
  }

  if (typeof orderId === "string" && orderId) {
    await prisma.order.update({ where: { id: orderId }, data: { paymentProofUrl: url } }).catch(() => {});
  }

  return NextResponse.json({ url });
}
