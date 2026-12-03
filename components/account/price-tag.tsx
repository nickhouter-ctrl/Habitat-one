"use client";

import { useLocale, useTranslations } from "next-intl";
import { Lock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatEur } from "@/lib/account/intl";
import { usePrices, resolvePrice } from "./price-provider";

/** Nette psychologische prijs: rond naar het dichtstbijzijnde hele bedrag en eindig op ,95. */
function charm(n: number): number {
  if (n < 1) return Math.round(n * 100) / 100;
  // Een prijs die al op een heel bedrag staat (merkproducten: naar boven
  // afgerond op € 5/€ 10) blijft heel — daar hoort geen ,95 onder.
  if (Math.abs(n - Math.round(n)) < 0.011) return Math.round(n);
  return Math.round(n) - 0.05;
}

/**
 * Toont de prijs (ex. btw) voor de ingelogde klant, of — uitgelogd — een subtiele
 * "prijs met account"-melding die naar de accountaanvraag linkt.
 */
export function PriceTag({
  sku,
  skus,
  fallbacks,
  name,
  className = "",
  asLink = true,
}: {
  sku?: string | null;
  /** Alle maat-/versie-SKU's — voor een "vanaf"-prijs op de kaart. */
  skus?: (string | null | undefined)[];
  /**
   * Terugval in volgorde: de eerste SKU met een prijs wint, zonder "vanaf".
   * Voor varianten die alleen een kleurcode dragen ("WHI") en zelf geen prijs
   * hebben — dan geldt de prijs van het product.
   */
  fallbacks?: (string | null | undefined)[];
  /** Productnaam voor de op-naam-fallback (bv. Flexible Stone zonder SKU-match). */
  name?: string | null;
  className?: string;
  /** false binnen een product-<Link> (voorkomt geneste anchors). */
  asLink?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("account");
  const state = usePrices();
  const { loggedIn, tier, loading } = state;

  if (loading) return <span className={`inline-block h-4 w-16 animate-pulse rounded bg-black/5 ${className}`} aria-hidden />;

  if (!loggedIn) {
    const inner = (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
        <Lock className="h-3 w-3" /> {t("priceWithAccount")}
      </span>
    );
    return asLink ? (
      <Link href="/account/login" className={`hover:text-neutral-800 ${className}`}>
        {inner}
      </Link>
    ) : (
      <span className={className}>{inner}</span>
    );
  }

  // Alle kandidaat-prijzen verzamelen (hoofd-SKU + maat-SKU's), anders op naam.
  const seen = [sku, ...(skus ?? [])].filter((s): s is string => !!s);
  const found: { price: number; retailPrice?: number | null; vat: number }[] = [];
  for (const s of seen) {
    const hit = state.prices[s];
    if (hit && hit.price > 0) found.push(hit);
  }
  if (found.length === 0) {
    for (const f of fallbacks ?? []) {
      const hit = f ? state.prices[f] : null;
      if (hit && hit.price > 0) { found.push(hit); break; }
    }
  }
  if (found.length === 0) {
    const byN = resolvePrice(state, null, name);
    if (byN && byN.price > 0) found.push(byN);
  }
  if (found.length === 0) return <span className={`text-xs text-neutral-400 ${className}`}>{t("priceOnRequest")}</span>;

  const min = found.reduce((a, b) => (b.price < a.price ? b : a));
  const multiple = new Set(found.map((f) => f.price)).size > 1;

  // Particulier ziet incl. btw (charm-prijs op ,95), zakelijk (aannemer) ziet excl. btw (exact).
  const incl = tier === "particulier";
  const shown = incl ? charm(min.price * (1 + min.vat / 100)) : min.price;

  const retail = min.retailPrice;
  const discounted = !incl && typeof retail === "number" && Number.isFinite(retail) && retail > min.price && min.price > 0;
  const percentage = discounted ? Math.round((1 - min.price / retail) * 1000) / 10 : 0;

  if (discounted) {
    const vanaf = multiple ? `${t("priceFrom")} ` : "";
    return (
      <span className={`block font-semibold text-neutral-900 ${className}`}>
        <span className="block text-[0.85em] font-normal text-neutral-500">
          <span className="mr-1 text-xs font-medium uppercase tracking-wide">{t("normalPrice")}</span>
          {vanaf}<del>{formatEur(retail, locale)}</del>{" "}
          <span className="text-xs">{t("exclVat")}</span>
        </span>
        <span className="block">
          <span className="mr-1 text-xs font-medium uppercase tracking-wide text-neutral-700">{t("yourPrice")}</span>
          {vanaf}{formatEur(shown, locale)}{" "}
          <span className="text-xs font-normal text-neutral-500">{t("exclVat")}</span>
        </span>
        {percentage > 0 && <span className="mt-1 block text-xs font-medium text-terracotta-600">{t("businessDiscount", { percent: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(percentage) })}</span>}
      </span>
    );
  }

  return (
    <span className={`font-semibold text-neutral-900 ${className}`}>
      {multiple ? `${t("priceFrom")} ` : ""}
      {formatEur(shown, locale)}{" "}
      <span className="text-xs font-normal text-neutral-500">{incl ? t("inclVat") : t("exclVat")}</span>
    </span>
  );
}
