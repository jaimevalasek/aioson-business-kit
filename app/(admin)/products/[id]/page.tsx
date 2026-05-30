import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { getProduct } from "@/lib/repositories/products";
import { centsToInput } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(Number(id));
  if (!product) notFound();

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Catálogo</p>
            <h1 className="ao-page-header-title">Editar produto</h1>
          </div>
        </div>
      </div>
      <ProductForm
        initial={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          aiosonAppId: product.aiosonAppId,
          description: product.description ?? "",
          status: product.status,
          pricingModel: product.pricingModel,
          price: centsToInput(product.priceAmount),
          currency: product.currency,
        }}
      />
    </>
  );
}
