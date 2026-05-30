import { ProductForm } from "@/components/admin/ProductForm";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ app?: string }>;
}) {
  const sp = await searchParams;
  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Catálogo</p>
            <h1 className="ao-page-header-title">Novo produto</h1>
          </div>
        </div>
      </div>
      <ProductForm defaultAppId={sp.app} />
    </>
  );
}
