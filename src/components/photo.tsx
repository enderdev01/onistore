import Image from "next/image";
import { PHOTO_WIDTHS } from "@/lib/photo-widths";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  loading?: "eager" | "lazy";
  unoptimized?: boolean;
};

/** Foto que llena su contenedor (que debe ser `relative`). */
export function Photo({ src, alt, sizes, className, priority, loading, unoptimized }: Props) {
  if (!src.startsWith("/media/"))
    return <Image src={src} alt={alt} fill sizes={sizes} className={className} priority={priority} loading={loading} unoptimized={unoptimized} />;

  // /_next/image solo lee archivos de public/. Las fotos subidas están en R2 y las
  // redimensiona su propia ruta: /media/<archivo>?w=<ancho>
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${src}?w=1200`}
      srcSet={PHOTO_WIDTHS.map((w) => `${src}?w=${w} ${w}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      loading={loading ?? (priority ? "eager" : "lazy")}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={cn("absolute inset-0 h-full w-full", className)}
    />
  );
}
