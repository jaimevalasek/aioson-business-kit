"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  saveProductAction,
  type ProductFormState,
} from "@/lib/services/products-actions";

export type ProductFormInitial = {
  id: number;
  name: string;
  slug: string;
  aiosonAppId: string;
  description: string;
  status: string;
  pricingModel: string;
  price: string;
  currency: string;
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProductForm({
  initial,
  defaultAppId,
}: {
  initial?: ProductFormInitial;
  defaultAppId?: string;
}) {
  const [state, action, pending] = useActionState<ProductFormState, FormData>(
    saveProductAction,
    undefined,
  );
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));

  return (
    <form
      action={action}
      className="ao-card"
      style={{ display: "grid", gap: "14px", maxWidth: "620px" }}
    >
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}

      <div className="ao-field">
        <label className="ao-field-label" htmlFor="name">Nome</label>
        <input
          id="name"
          name="name"
          className="ao-input"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          required
          maxLength={160}
        />
      </div>

      <div className="ao-field">
        <label className="ao-field-label" htmlFor="slug">Slug (URL pública da venda)</label>
        <input
          id="slug"
          name="slug"
          className="ao-input"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugTouched(true);
          }}
          pattern="[a-z0-9-]+"
          required
          maxLength={160}
        />
        <span className="ao-help">Página pública: /apps/{slug || "seu-slug"}</span>
      </div>

      <div className="ao-field">
        <label className="ao-field-label" htmlFor="aiosonAppId">App da Aioson (aioson_app_id)</label>
        <input
          id="aiosonAppId"
          name="aiosonAppId"
          className="ao-input"
          defaultValue={initial?.aiosonAppId ?? defaultAppId ?? ""}
          required
          maxLength={64}
        />
        <span className="ao-help">Vincule ao app publicado no aioson.com (ex.: app_123).</span>
      </div>

      <div className="ao-field">
        <label className="ao-field-label" htmlFor="description">Descrição</label>
        <textarea
          id="description"
          name="description"
          className="ao-textarea"
          defaultValue={initial?.description ?? ""}
          maxLength={2000}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
        <div className="ao-field">
          <label className="ao-field-label" htmlFor="status">Status</label>
          <select id="status" name="status" className="ao-select" defaultValue={initial?.status ?? "draft"}>
            <option value="draft">Rascunho</option>
            <option value="published">Publicado</option>
            <option value="archived">Arquivado</option>
          </select>
        </div>
        <div className="ao-field">
          <label className="ao-field-label" htmlFor="pricingModel">Modelo</label>
          <select id="pricingModel" name="pricingModel" className="ao-select" defaultValue={initial?.pricingModel ?? "one_time"}>
            <option value="one_time">Compra única</option>
            <option value="monthly">Mensal</option>
            <option value="yearly">Anual</option>
          </select>
        </div>
        <div className="ao-field">
          <label className="ao-field-label" htmlFor="price">Preço</label>
          <input id="price" name="price" className="ao-input" defaultValue={initial?.price ?? ""} placeholder="49,90" required />
        </div>
      </div>

      <input type="hidden" name="currency" value={initial?.currency ?? "BRL"} />

      {state?.error ? (
        <span className="ao-help" style={{ color: "var(--accent-3)" }}>{state.error}</span>
      ) : null}

      <div style={{ display: "flex", gap: "10px" }}>
        <button type="submit" className="ao-btn-ghost" disabled={pending}>
          {pending ? "Salvando…" : "Salvar produto"}
        </button>
        <Link href="/products" className="ao-btn-ghost">Cancelar</Link>
      </div>
    </form>
  );
}
