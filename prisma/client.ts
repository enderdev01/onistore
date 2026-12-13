// Cliente de Prisma para los scripts (seed, importador), que corren en Node.
// Con CLOUDFLARE_D1_TOKEN escriben en la base de datos real; sin él, en la D1 local.
import { globSync } from "node:fs";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";
import { DATABASE_ID } from "../cloudflare.config";

export const remote = Boolean(process.env.CLOUDFLARE_D1_TOKEN);

function localUrl() {
  const [file] = globSync(".cloudflare/state/v3/d1/**/*.sqlite").filter((f) => !f.endsWith("metadata.sqlite"));
  if (!file) throw new Error("No hay base de datos local. Ejecuta antes: npm run db:migrate");
  return `file:${process.cwd()}/${file}`;
}

export const prisma = remote
  ? new PrismaClient({
      adapter: new PrismaD1({
        CLOUDFLARE_D1_TOKEN: process.env.CLOUDFLARE_D1_TOKEN!,
        CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID!,
        CLOUDFLARE_DATABASE_ID: DATABASE_ID,
      }),
    })
  : new PrismaClient({ adapter: new PrismaLibSQL({ url: localUrl() }) });
