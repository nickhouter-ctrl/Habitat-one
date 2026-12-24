// De zoekindex heeft vertaalde labels nodig (productnamen, collecties, ruimtes).
// Die staan in de next-intl-berichten, dus haalt deze helper ze op en giet ze in
// de vorm die lib/search verwacht. Apart bestand zodat de index zelf puur blijft
// en zonder next-intl te testen is.

import { getTranslations } from "next-intl/server";
import { isCatalogusMerk } from "@/lib/data/brands";
import type { SearchLabels } from "@/lib/search";
import { getProductBySlug } from "@/lib/data/catalog";
import { productName } from "@/lib/data/catalog-i18n";

export async function getSearchLabels(locale: string): Promise<SearchLabels> {
  const t = await getTranslations({ locale, namespace: "products" });
  const ts = await getTranslations({ locale, namespace: "spaces" });
  const tq = await getTranslations({ locale, namespace: "search" });

  const kind = { collection: "kindCategory", space: "kindSpace", service: "kindService" } as const;

  return {
    // Zonder eigen vertaling: Brauer-namen (Nederlands in de bron) via het
    // woordenboek, zodat er in /es geen Nederlandse zoeksuggesties verschijnen.
    productName: (slug) => {
      if (t.has(`i18n.${slug}.name`)) return t(`i18n.${slug}.name`);
      const p = getProductBySlug(slug);
      return p && isCatalogusMerk(p) ? productName(p.name, locale) : null;
    },
    productShort: (slug) => (t.has(`i18n.${slug}.short`) ? t(`i18n.${slug}.short`) : null),
    collectionLabel: (key) => (t.has(key) ? t(key) : key),
    spaceName: (slug) => (ts.has(`names.${slug}`) ? ts(`names.${slug}`) : slug),
    categoryKind: (group) => tq(kind[group]),
  };
}
