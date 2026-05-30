import { prisma } from "@/lib/db";

export type ProductData = {
  name: string;
  slug: string;
  aiosonAppId: string;
  description: string | null;
  status: "draft" | "published" | "archived";
  pricingModel: "one_time" | "monthly" | "yearly";
  priceAmount: number; // centavos
  currency: string;
};

export function listProducts() {
  return prisma.product.findMany({ orderBy: { createdAt: "desc" } });
}

export function getProduct(id: number) {
  return prisma.product.findUnique({ where: { id } });
}

export function getPublishedBySlug(slug: string) {
  return prisma.product.findFirst({ where: { slug, status: "published" } });
}

export function createProduct(data: ProductData) {
  return prisma.product.create({ data });
}

export function updateProduct(id: number, data: ProductData) {
  return prisma.product.update({ where: { id }, data });
}
