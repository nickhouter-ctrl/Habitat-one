/**
 * De merken die we voeren.
 *
 * Klein en met de hand bijgehouden: er komen een paar merken bij, geen
 * honderden, en het logo moet toch als bestand in `public/brands/` gecommit
 * worden. Een tabel eromheen zou alleen maar bewegende delen toevoegen.
 *
 * `brandOf()` is de enige manier waarop de rest van de site aan een merk komt,
 * zodat het merk van een product nergens meer uit de productnaam geraden hoeft
 * te worden.
 */

export type Brand = {
  slug: string;
  name: string;
  /** Pad in `public/`. SVG waar het kan, anders webp. Leeg = naam als woordmerk. */
  logo?: string;
  /** Verhouding van het logobestand, zodat next/image niet hoeft te gokken. */
  logoWidth?: number;
  logoHeight?: number;
  url?: string;
  /**
   * Een volledige merkcatalogus die wij doorverkopen (Brauer): vierkante
   * packshots, Nederlandse catalogusnamen, eigen materiaallabels en een eigen
   * merkpagina. Onze eigen assortimenten dragen alleen de merknaam — hun
   * foto's, namen en filters blijven van ons.
   */
  catalogus?: boolean;
};

export const BRANDS: Record<string, Brand> = {
  brauer: {
    slug: "brauer",
    name: "BRAUER",
    logo: "/brands/brauer.svg",
    logoWidth: 600,
    logoHeight: 102,
    url: "https://www.brauerkranen.nl",
    catalogus: true,
  },
  veoluno: {
    slug: "veoluno",
    name: "VEOLUNO",
    // Het woordmerk van veoluno.com (zonder de tagline), vrijstaand.
    logo: "/brands/veoluno.png",
    logoWidth: 1998,
    logoHeight: 390,
    url: "https://veoluno.com",
  },
  "flex-surfaces": {
    slug: "flex-surfaces",
    name: "FLEX-SURFACES",
    // Het woordmerk uit het aangeleverde logo, vrijstaand gemaakt: de letters
    // zijn uitgespaard, dus het blok staat goed op elke lichte ondergrond.
    logo: "/brands/flex-surfaces.png",
    logoWidth: 1127,
    logoHeight: 214,
    url: "https://flex-surfaces.com",
  },
};

/** Het merk van een product, of null voor ons eigen assortiment. */
export function brandOf(product: { brand?: string | null }): Brand | null {
  const slug = product.brand?.toLowerCase().trim();
  return slug ? (BRANDS[slug] ?? null) : null;
}

/**
 * Hoort dit product bij een doorverkochte merkcatalogus? Dat bepaalt de
 * vierkante packshot-weergave en de catalogusnamen — níet of er een merknaam
 * boven de kaart staat.
 */
export function isCatalogusMerk(product: { brand?: string | null }): boolean {
  return brandOf(product)?.catalogus === true;
}
