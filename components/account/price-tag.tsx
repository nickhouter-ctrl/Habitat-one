"use client";

import { useLocale, useTranslations } from "next-intl";
import { Lock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatEur } from "@/lib/account/intl";
import { usePrices, resolvePrice, normalePrijs } from "./price-provider";

/** Nette psychologische prijs: rond naar het dichtstbijzijnde hele bedrag en eindig op ,95. */
function charm(n: number): number {
  if (n < 1) return Math.round(n * 100) / 100;
  // Een prijs die al op een heel bedrag staat (merkproducten: naar boven
  // afgerond op € 5/€ 10) blijft heel — daar hoort geen ,95 onder.
  if (Math.abs(n - Math.round(n)) < 0.011) return Math.round(n);
  return Math.round(n) - 0.05;
}

/**
 * Toont de prijs voor de ingelogde klant, of — uitgelogd — een subtiele
 * "prijs met account"-melding die naar de accountaanvraag linkt.
 *
 * Iedereen ziet dezelfde normale prijs incl. btw: particulier en zakelijk
 * maken op de site geen verschil meer (keuze Nick 23-12-2026).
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
  const { loggedIn, loading } = state;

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

  const min = found.reduce((a, b) => (normalePrijs(b) < normalePrijs(a) ? b : a));
  const multiple = new Set(found.map(normalePrijs)).size > 1;

  // De normale prijs incl. btw, met een charm-prijs op ,95 — voor elke klant
  // dezelfde. Geen doorgestreepte prijs en geen kortingsregel meer.
  const shown = charm(normalePrijs(min) * (1 + min.vat / 100));

  return (
    <span className={`font-semibold text-neutral-900 ${className}`}>
      {multiple ? `${t("priceFrom")} ` : ""}
      {formatEur(shown, locale)}{" "}
      <span className="text-xs font-normal text-neutral-500">{t("inclVat")}</span>
    </span>
  );
}
