"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { createProduct, updateProduct } from "@/lib/repositories/products";
import { parseMoneyToCents } from "@/lib/money";

export type ProductFormState = { error?: string } | undefined;

// Validação server-side (SEC-SBD-01): limites de tamanho/tipo + slug constrito.
const schema = z.object({
  name: z.string().min(1, "Nome obrigatório").max(160),
  slug: z
    .string()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Slug: apenas a-z, 0-9 e hífen"),
  aiosonAppId: z
    .string()
    .min(1, "App da Aioson obrigatório")
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "App ID: apenas letras, números, _ e -"),
  description: z.string().max(2000).optional(),
  status: z.enum(["draft", "published", "archived"]),
  pricingModel: z.enum(["one_time", "monthly", "yearly"]),
  price: z.string().min(1, "Preço obrigatório"),
  currency: z.string().length(3),
});

export async function saveProductAction(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const session = await getSession();
  if (!session.operator) return { error: "Não autorizado." };

  const parsed = schema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    aiosonAppId: formData.get("aiosonAppId"),
    description: formData.get("description") || undefined,
    status: formData.get("status"),
    pricingModel: formData.get("pricingModel"),
    price: formData.get("price"),
    currency: (formData.get("currency") as string) || "BRL",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const cents = parseMoneyToCents(parsed.data.price);
  if (cents == null) return { error: "Preço inválido." };

  const data = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    aiosonAppId: parsed.data.aiosonAppId,
    description: parsed.data.description ?? null,
    status: parsed.data.status,
    pricingModel: parsed.data.pricingModel,
    priceAmount: cents,
    currency: parsed.data.currency.toUpperCase(),
  };

  const idRaw = formData.get("id");
  try {
    if (idRaw) {
      await updateProduct(Number(idRaw), data);
    } else {
      await createProduct(data);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erro ao salvar.";
    if (msg.includes("Unique") || msg.includes("slug")) {
      return { error: "Slug já em uso por outro produto." };
    }
    return { error: msg };
  }

  revalidatePath("/products");
  redirect("/products");
}
