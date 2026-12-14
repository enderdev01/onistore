import type { Metadata } from "next";
import { Bebas_Neue, DM_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "@/lib/site";
import { WHATSAPP } from "@/lib/whatsapp";

const bebas = Bebas_Neue({ variable: "--font-bebas", weight: "400", subsets: ["latin"], display: "swap" });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], display: "swap" });
// Noto Serif JP solo con los caracteres de los textos `font-jp` (アウトレット 鬼 本物の魂):
// la familia completa añadía 450 KB de CSS a cada página. Para otros textos hay que
// volver a generar el archivo: fonts.googleapis.com/css2?family=Noto+Serif+JP&text=...
const notoJp = localFont({ src: "../fonts/noto-serif-jp-subset.woff2", variable: "--font-noto-jp", weight: "400", preload: false, display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Tienda Otaku de Anime y Manga en Perú`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["anime", "manga", "figuras", "Blu-ray", "anime goods", "bookarts", "otaku", "Perú", "tienda anime", "coleccionables"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "es_PE",
    url: SITE_URL,
    title: `${SITE_NAME} — Tienda Otaku de Anime y Manga`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: `${SITE_NAME} — Tienda Otaku`, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/brand/oni-icon.png`,
  image: `${SITE_URL}/brand/oni-icon.png`,
  description: SITE_DESCRIPTION,
  areaServed: "PE",
  sameAs: ["https://instagram.com/onistore.jp", "https://tiktok.com/@onistore.jp"],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    telephone: `+${WHATSAPP}`,
    areaServed: "PE",
    availableLanguage: "Spanish",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${bebas.variable} ${dmSans.variable} ${notoJp.variable} h-full antialiased`}>
      <body className="min-h-full bg-oni-black text-oni-bone">
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      </body>
    </html>
  );
}
