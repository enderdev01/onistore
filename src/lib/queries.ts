import { cache } from "react";
import { prisma } from "./prisma";
import type { Prisma } from "@/generated/prisma/client";

export type Availability = "instock" | "preorder";
export type CatalogParams = {
  category?: string; // slug
  condition?: string; // NUEVO|...
  q?: string;
  min?: number; // soles
  max?: number;
  tag?: string;
  genre?: string;
  brand?: string;
  oferta?: boolean; // solo con descuento
  availability?: Availability;
  chancaditos?: boolean;
  sort?: "nuevo" | "precio-asc" | "precio-desc" | "nombre";
  page?: number;
  perPage?: number;
};

/**
 * `contains` para búsquedas de texto. SQLite ignora mayúsculas solo en ASCII: con
 * tildes o ñ se prueban también las variantes ("ángel" encuentra "Ángel").
 */
export function matches<F extends string>(fields: readonly F[], term: string) {
  const lower = term.toLowerCase();
  const variants = /[^\x00-\x7f]/.test(term)
    ? [...new Set([term, lower, term.toUpperCase(), lower.charAt(0).toUpperCase() + lower.slice(1)])]
    : [term];
  return fields.flatMap((field) => variants.map((v) => ({ [field]: { contains: v } }) as Record<F, { contains: string }>));
}

export function effectivePriceCents(p: { priceCents: number; discountCents: number | null }) {
  return p.discountCents ?? p.priceCents;
}

export async function getCatalog(params: CatalogParams) {
  const perPage = params.perPage ?? 12;
  const page = Math.max(1, params.page ?? 1);

  const where: Prisma.ProductWhereInput = { active: true };
  // Cada cláusula con su propio OR va al array AND para no pisarse entre sí.
  const and: Prisma.ProductWhereInput[] = [];

  // Categoría: coincide con la principal O con una adicional.
  if (params.category)
    and.push({
      OR: [
        { category: { slug: params.category } },
        { extraCategories: { some: { category: { slug: params.category } } } },
      ],
    });
  if (params.condition) where.condition = params.condition;
  if (params.chancaditos) where.isChancadito = true;
  if (params.tag) where.tags = { some: { tag: { slug: params.tag } } };
  if (params.genre) where.genres = { some: { genre: { slug: params.genre } } };
  if (params.brand) where.brand = params.brand;
  if (params.oferta) where.discountCents = { not: null };
  if (params.availability === "instock") {
    where.stock = { gt: 0 };
    if (!params.condition) where.condition = { not: "PREORDER" };
  } else if (params.availability === "preorder") {
    where.condition = "PREORDER";
  }
  if (params.q) {
    const tokens = params.q.trim().split(/\s+/).filter(Boolean);
    for (const t of tokens)
      and.push({
        OR: matches(["name", "anime", "brand", "description"], t),
      });
  }
  if (and.length) where.AND = and;

  // Filtro de precio sobre priceCents (aprox; el efectivo se calcula en UI)
  if (params.min != null || params.max != null) {
    where.priceCents = {};
    if (params.min != null) where.priceCents.gte = params.min * 100;
    if (params.max != null) where.priceCents.lte = params.max * 100;
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    params.sort === "precio-asc"
      ? { priceCents: "asc" }
      : params.sort === "precio-desc"
        ? { priceCents: "desc" }
        : params.sort === "nombre"
          ? { name: "asc" }
          : { createdAt: "desc" };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
        where,
      orderBy,
      include: { images: { orderBy: { order: "asc" }, take: 1 }, category: true },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where }),
  ]);

  return { items, total, page, perPage, pages: Math.ceil(total / perPage) };
}

// Cacheado por request (React cache): la página de producto y su generateMetadata
// lo llaman por separado; así solo se golpea la DB una vez por render.
export const getProductBySlug = cache(async (slug: string) => {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { order: "asc" } },
      category: true,
      extraCategories: { include: { category: true } },
      tags: { include: { tag: true } },
      genres: { include: { genre: true } },
    },
  });
});

export async function getRelated(categoryId: string, excludeId: string, take = 6) {
  return prisma.product.findMany({
    where: { categoryId, active: true, id: { not: excludeId } },
    include: { images: { take: 1, orderBy: { order: "asc" } }, category: true },
    take,
  });
}

// Data de referencia que varias partes de una misma página piden a la vez (el
// header usa getCategories en todas): cache() la lee una sola vez por request.
export const getCategories = cache(() => prisma.category.findMany({ orderBy: { order: "asc" } }));

export const getTags = cache(() => prisma.tag.findMany({ orderBy: { name: "asc" } }));

export const getGenres = cache(() => prisma.genre.findMany({ orderBy: [{ kind: "asc" }, { order: "asc" }] }));

// Marcas/fabricantes presentes en el catálogo (distinct), para el filtro.
export const getBrands = cache(async () => {
  const rows = await prisma.product.findMany({
    where: { active: true, brand: { not: null } },
    select: { brand: true },
    distinct: ["brand"],
    orderBy: { brand: "asc" },
  });
  return rows.map((r) => r.brand!).filter(Boolean);
});

export async function getFeatured(take = 8) {
  const featured = await prisma.product.findMany({
    where: { active: true, featured: true },
    include: { images: { take: 1, orderBy: { order: "asc" } }, category: true },
    take,
  });
  if (featured.length >= take) return featured;

  // Lanzamiento: aún no hay (suficientes) productos marcados como destacados,
  // así que rellenamos el rail con productos aleatorios. Cuando el admin marque
  // destacados reales, esos toman prioridad y el relleno desaparece solo.
  const need = take - featured.length;
  const pool = await prisma.product.findMany({
    where: { active: true, featured: false, id: { notIn: featured.map((p) => p.id) } },
    include: { images: { take: 1, orderBy: { order: "asc" } }, category: true },
    take: 100,
  });
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return [...featured, ...pool.slice(0, need)];
}

export async function getLatest(take = 10) {
  return prisma.product.findMany({
    where: { active: true },
    include: { images: { take: 1, orderBy: { order: "asc" } }, category: true },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export async function getChancaditos(take = 8) {
  // Zona Chancaditos: solo outlet (items con detalle).
  return prisma.product.findMany({
    where: { active: true, isChancadito: true },
    include: { images: { take: 1, orderBy: { order: "asc" } }, category: true },
    take,
  });
}

/** Búsqueda ligera para el preview en vivo del buscador */
export async function searchProducts(q: string, take = 6) {
  const tokens = q.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  return prisma.product.findMany({
    where: {
      active: true,
      AND: tokens.map((t) => ({
        OR: matches(["name", "anime", "brand"], t),
      })),
    },
    include: { images: { take: 1, orderBy: { order: "asc" } } },
    orderBy: { featured: "desc" },
    take,
  });
}

/** Sugerencias para el admin: productos con título parecido, para copiar su data. */
export async function getProductSuggestions(q: string, excludeId?: string) {
  const tokens = q
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !/^(vol|vol\.|tomo|n°|nro|#)$/.test(t));
  if (!tokens.length) return [];

  const candidates = await prisma.product.findMany({
    where: {
      id: excludeId ? { not: excludeId } : undefined,
      OR: tokens.flatMap((t) => matches(["name", "anime"], t)),
    },
    include: {
      images: { orderBy: { order: "asc" } },
      genres: true,
      category: true,
    },
    take: 25,
  });

  // Rankea por cantidad de tokens presentes en nombre+anime
  const scored = candidates
    .map((p) => {
      const hay = `${p.name} ${p.anime ?? ""}`.toLowerCase();
      const score = tokens.reduce((n, t) => n + (hay.includes(t) ? 1 : 0), 0);
      return { p, score };
    })
    .filter((x) => x.score >= Math.min(2, tokens.length))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return scored.map(({ p }) => ({
    id: p.id,
    name: p.name,
    anime: p.anime,
    brand: p.brand,
    sku: p.sku,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    priceCents: p.priceCents,
    discountCents: p.discountCents,
    condition: p.condition,
    description: p.description,
    isChancadito: p.isChancadito,
    chancaditoReason: p.chancaditoReason,
    images: p.images.map((i) => i.url),
    genreIds: p.genres.map((g) => g.genreId),
  }));
}

export const getBanners = cache(() => prisma.banner.findMany({ where: { active: true }, orderBy: { order: "asc" } }));

export type CatalogItem = Awaited<ReturnType<typeof getCatalog>>["items"][number];
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;
