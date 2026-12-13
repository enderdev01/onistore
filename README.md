# 👹 ONISTORE — Ecommerce Otaku

Tienda online de figuras, manga, Blu-ray y merch de anime. Mobile-first, panel admin con base de datos, checkout por WhatsApp + Yape/Plin.

Stack: **Next.js 16** (App Router) · **React 19** · **Tailwind v4** · **Prisma 6** · **Cloudflare Workers** (vinext) · **D1** (datos) · **R2** (fotos) · **Zustand** (carrito) · **jose** (sesión admin).

---

## 🚀 Correr en local

Requiere **Node 24**.

```bash
npm install
cp .env.example .env   # y cambia AUTH_SECRET
npm run placeholders   # genera imágenes placeholder de marca
npm run db:migrate     # crea la base de datos local (D1)
npm run db:seed        # carga categorías, productos demo, banners y admin
npm run dev            # http://localhost:3000
```

### Comandos útiles
| Comando | Qué hace |
|---|---|
| `npm run db:seed` | Borra la BD **local** y carga datos de ejemplo |
| `npm run db:migrate` | Aplica `migrations/` a la BD local |
| `npm run db:migrate:prod` | Aplica `migrations/` a la BD real |
| `npm run import:catalog -- archivo.csv` | Importa un CSV/XLSX (sin `--commit` solo revisa) |
| `npm run build` | Build de producción |

Los scripts usan la BD local. El importador y los géneros escriben en la real si defines
`CLOUDFLARE_D1_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.

### Cambiar el esquema
Edita `prisma/schema.prisma` y genera el SQL comparándolo con la versión anterior:

```bash
git show HEAD:prisma/schema.prisma > /tmp/antes.prisma
npx prisma migrate diff --from-schema-datamodel /tmp/antes.prisma \
  --to-schema-datamodel prisma/schema.prisma --script > migrations/0002_cambio.sql
```

---

## 🔐 Panel admin

`http://localhost:3000/admin` · login en `/admin/login`

- **Usuario:** `admin@onistore.pe`
- **Clave:** `onistore123`  *(cambia `ADMIN_EMAIL` / `ADMIN_PASSWORD` en `.env` y vuelve a sembrar)*

Gestiona: **productos** (con subida de imágenes), **pedidos** (estados + comprobantes + contacto directo), **banners** del hero, y **mensajes** de contacto.

---

## ⚙️ Configuración (`.env`)

```
AUTH_SECRET="..."                   # secreto de sesión (cambiar en prod)
NEXT_PUBLIC_WHATSAPP="51993109998"  # WhatsApp del negocio (intl, sin +)
NEXT_PUBLIC_YAPE_NUMBER="993109998"
NEXT_PUBLIC_YAPE_NAME="ONISTORE"
ADMIN_EMAIL / ADMIN_PASSWORD
```

---

## 🛒 Funcionalidades

- Hero con **slider** (gestionable desde admin)
- Catálogo con **filtros**: categoría, condición, precio, anime, orden + **Zona Chancaditos** (outlet)
- Ficha de producto con galería, stock, condición, consulta directa por WhatsApp
- **Carrito** persistente + **checkout** (WhatsApp y Yape/Plin con subida de comprobante)
- **Botón flotante de WhatsApp** + barra inferior mobile
- 100% **mobile-first**, tema oni (negro/rojo/dorado)

---

## 🌐 Deploy a producción (Cloudflare)

Cada push a `main` compila y publica el Worker `onistore` (Workers Builds). A mano: `npm run deploy`.

- **Datos:** D1 `onistore-db`. Si hay migraciones nuevas, ejecuta antes `npm run db:migrate:prod`.
- **Fotos y comprobantes:** bucket R2 `onistore-uploads`, servidos en `/media/<archivo>`.
- **Secreto:** `AUTH_SECRET`, en el Worker (Settings → Variables and Secrets). Sin él, el panel no deja entrar.
- **Datos públicos** (`NEXT_PUBLIC_*`): se leen al compilar (Settings → Build). Si faltan, se usan los valores por defecto del código.

---

## 🎨 Recursos gráficos pendientes

Ver **`RECURSOS-GRAFICOS.md`** — lista de todas las imágenes reales que faltan
(hero, fotos de producto, QR de Yape, favicon, OG) con tamaños recomendados.
Mientras tanto el sitio usa placeholders generados con la marca.
