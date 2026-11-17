"use client";

import { useId, useState, type ComponentProps } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ImageOff } from "lucide-react";
import { PriceTag } from "@/components/account/price-tag";
import { ProductQuoteActions } from "@/components/product-quote-actions";
import type { BasinAccessory } from "@/lib/data/basin-accessories";
import { term } from "@/lib/data/catalog-i18n";

type Props = ComponentProps<typeof ProductQuoteActions> & { accessories: BasinAccessory[] };

export function BasinQuoteActions({ accessories, ...quoteProps }: Props) {
  const t = useTranslations("basinAccessories");
  const tb = useTranslations("brands");
  const tp = useTranslations("products");
  const locale = useLocale();
  const id = useId();
  const [selection, setSelection] = useState<Record<string, string>>({});
  const selected = accessories.flatMap(product => product.combinations
    .filter(c => c.sku === selection[product.kind])
    .map(combination => ({ product, combination })));
  const additionalItems = selected.map(({ product, combination }) => ({
    slug: product.slug, name: term(product.name, locale),
    variant: term(combination.options.kleur, locale),
    sku: combination.sku, image: combination.image ?? null,
  }));

  return (
    <>
      <section aria-labelledby={`${id}-title`} className="mb-8">
        <h2 id={`${id}-title`} className="font-display text-xl text-ink">{t("title")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("intro")}</p>
        <div className="mt-5 space-y-4">
          {(["waste", "siphon"] as const).map(kind => {
            const products = accessories.filter(p => p.kind === kind);
            if (!products.length) return null;
            const current = selected.find(s => s.product.kind === kind);
            const product = current?.product;
            const combination = current?.combination;
            const inputId = `${id}-${kind}`;
            return (
              <fieldset key={kind} className="rounded-sm border border-ink/15 p-4">
                <legend className="px-2 text-sm font-medium text-ink">{t(kind)}</legend>
                <label htmlFor={inputId} className="sr-only">{t(kind)}</label>
                <select
                  id={inputId}
                  className="w-full rounded-sm border border-ink/20 bg-paper px-3 py-2.5 text-sm text-ink"
                  value={product?.slug ?? ""}
                  onChange={event => {
                    const next = products.find(p => p.slug === event.target.value);
                    const preferred = next?.combinations.find(c => c.options.kleur === combination?.options.kleur)
                      ?? next?.combinations.find(c => c.options.kleur === "Chroom") ?? next?.combinations[0];
                    setSelection(previous => ({ ...previous, [kind]: preferred?.sku ?? "" }));
                  }}
                >
                  <option value="">{t("none")}</option>
                  {products.map(p => <option key={p.slug} value={p.slug}>{term(p.name, locale)}</option>)}
                </select>
                {product && combination && (
                  <div className="mt-4 flex items-start gap-4">
                    <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden bg-white">
                      {combination.image
                        ? <Image src={combination.image} alt={`${term(product.name, locale)} — ${term(combination.options.kleur, locale)}`} fill sizes="80px" className="object-contain p-1" />
                        : <ImageOff className="size-5 text-ink/30" aria-label={tp("noImage")} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <label htmlFor={`${inputId}-colour`} className="mb-1 block text-xs text-ink-soft">{tb("colour")}</label>
                      <select
                        id={`${inputId}-colour`}
                        className="w-full rounded-sm border border-ink/20 bg-paper px-2 py-2 text-sm text-ink"
                        value={combination.sku}
                        onChange={event => setSelection(previous => ({ ...previous, [kind]: event.target.value }))}
                      >
                        {product.combinations.map(c => <option key={c.sku} value={c.sku}>{term(c.options.kleur, locale)}</option>)}
                      </select>
                      <div className="mt-2" aria-live="polite"><PriceTag sku={combination.sku} /></div>
                      <p className="mt-1 text-[0.65rem] text-ink-soft">{combination.sku}</p>
                      {combination.availableFrom && <p className="mt-1 text-xs text-ink-soft">{tp("availableFrom", { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${combination.availableFrom}T00:00:00Z`)) })}</p>}
                    </div>
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>
        {additionalItems.length > 0 && <p className="mt-4 text-xs leading-relaxed text-ink-soft" aria-live="polite">{t("selected", { count: additionalItems.length })}</p>}
      </section>
      <ProductQuoteActions {...quoteProps} additionalItems={additionalItems} />
    </>
  );
}
