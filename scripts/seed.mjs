// Seed de desenvolvimento — cria um produto publicado de exemplo.
//   node scripts/seed.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const product = await prisma.product.upsert({
  where: { slug: "demo-app" },
  update: {},
  create: {
    name: "App Demo",
    slug: "demo-app",
    aiosonAppId: "app_demo",
    description: "Produto de exemplo (seed) para validar o catálogo e a página pública.",
    status: "published",
    pricingModel: "monthly",
    priceAmount: 4990,
    currency: "BRL",
  },
});

const total = await prisma.product.count();
console.log(`OK — produto "${product.name}" (id ${product.id}, ${product.priceAmount} centavos). Total: ${total}.`);

await prisma.$disconnect();
