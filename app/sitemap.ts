import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { catalogProducts, catalogSpaces, collectionHref, collections } from "@/lib/data/catalog";
import { services } from "@/lib/data/services";
import { projects } from "@/lib/data/projects";
import { getPublishedProperties } from "@/lib/data/properties";

const BASE = "https://www.habitat-one.com";

// Laatste inhoudelijke wijziging per groep. Bewust vaste datums i.p.v.
// `new Date()`: die gaf elke URL bij elke generatie dezelfde "vandaag"-datum,
// en zo'n lastmod negeert Google. Zet de datum van een groep vooruit wanneer
// de inhoud ervan echt verandert (tekst, producten, projecten) — niet bij
// een refactor of stijlwijziging.
const LASTMOD = {
  /** Vaste pagina's en hubs (teksten in messages/*.json, titels). */
  pages: new Date("2026-12-21"),
  /** Catalogus: lib/data/products.generated.ts + catalog.ts + productmeta. */
  products: new Date("2026-12-21"),
  /** lib/data/projects.generated.ts */
  projects: new Date("2026-12-01"),
  /** lib/data/services.ts + meta-descriptions. */
  services: new Date("2026-12-21"),
  /** Ruimtes: spaces.generated.ts + spaces.* in messages. */
  spaces: new Date("2026-12-08"),
} as const;

// localePrefix is "as-needed" with defaultLocale "en", so English has no
// prefix and the other locales are prefixed (/nl, /es, /de).
function urlFor(locale: string, path: string): string {
  const prefix = locale === "en" ? "" : `/${locale}`;
  if (path === "/") return `${BASE}${prefix}` || BASE;
  return `${BASE}${prefix}${path}`;
}

// One sitemap entry per path, with hreflang alternates for every locale.
function entry(
  path: string,
  opts: {
    changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority?: number;
    lastModified?: Date;
    /** Eigen afbeeldingen op deze pagina — levert een image-sitemap-entry op,
     *  zodat de productfoto's in Google Afbeeldingen terecht kunnen komen. */
    images?: string[];
  } = {},
): MetadataRoute.Sitemap[number] {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = urlFor(l, path);
  languages["x-default"] = urlFor("en", path);
  return {
    url: urlFor("en", path),
    lastModified: opts.lastModified ?? LASTMOD.pages,
    changeFrequency: opts.changeFrequency ?? "monthly",
    priority: opts.priority ?? 0.6,
    alternates: { languages },
    ...(opts.images?.length ? { images: opts.images } : {}),
  };
}

/** Alleen eigen, absolute afbeeldings-URL's horen in de image-sitemap; de
 *  Brauer-foto's staan op Supabase Storage. */
function ownImage(src: string | null | undefined): string[] {
  return src && src.startsWith("/") ? [`${BASE}${src}`] : [];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
    { path: "/", priority: 1.0, freq: "weekly" },
    // Lokale landingspagina voor "materiales de construcción en Xàbia".
    { path: "/building-materials-javea", priority: 0.9, freq: "monthly" },
    { path: "/products", priority: 0.9, freq: "weekly" },
    { path: "/products/all", priority: 0.8, freq: "weekly" },
    // Badkamer en accessoires wonen op de Brauer-merkpagina.
    { path: "/brands/brauer", priority: 0.8, freq: "weekly" },
    { path: "/brands/brauer/samenstellen", priority: 0.6, freq: "monthly" },
    { path: "/spaces", priority: 0.8, freq: "monthly" },
    { path: "/services", priority: 0.7, freq: "monthly" },
    { path: "/projects", priority: 0.7, freq: "monthly" },
    { path: "/properties", priority: 0.7, freq: "weekly" },
    { path: "/sale", priority: 0.6, freq: "monthly" },
    { path: "/showroom", priority: 0.6, freq: "monthly" },
    { path: "/about", priority: 0.6, freq: "yearly" },
    { path: "/contact", priority: 0.6, freq: "yearly" },
    { path: "/location", priority: 0.6, freq: "monthly" },
    { path: "/inspiration", priority: 0.7, freq: "weekly" },
    { path: "/inspiration/events", priority: 0.6, freq: "weekly" },
    { path: "/inspiration/news", priority: 0.6, freq: "weekly" },
    { path: "/inspiration/tips", priority: 0.6, freq: "monthly" },
    { path: "/inspiration/blog", priority: 0.6, freq: "weekly" },
    { path: "/inspiration/partners", priority: 0.6, freq: "monthly" },
    { path: "/inspiration/tips/bouwen-in-spanje-nie-vergunningen", priority: 0.6, freq: "monthly" },
    { path: "/inspiration/tips/materialen-mediterraan-klimaat", priority: 0.6, freq: "monthly" },
    { path: "/inspiration/tips/onze-open-prijsopbouw", priority: 0.6, freq: "monthly" },
    { path: "/inspiration/tips/binnen-buiten-een-materiaal", priority: 0.6, freq: "monthly" },
  ];

  // De keukenplanner hoort hier bewust NIET in: de pagina is nog niet publiek
  // en staat op noindex (app/[locale]/kitchen-planner/page.tsx). Voeg hem pas
  // toe bij de lancering, samen met de nav-regel in lib/data/site.ts.

  // Badkamer en accessoires wijzen naar de merkpagina (hierboven al opgenomen).
  const collectionPaths = collections
    .filter((c) => c.id !== "bathroom" && c.id !== "accessories")
    .map((c) => collectionHref(c.id));

  const items: MetadataRoute.Sitemap = [
    ...staticPaths.map((s) => entry(s.path, { priority: s.priority, changeFrequency: s.freq })),
    // Flexible Stone is de signatuurcollectie — zelfde gewicht als de hub.
    ...collectionPaths.map((p) =>
      entry(p, {
        priority: p === "/products/flexible-stone" ? 0.9 : 0.8,
        changeFrequency: "weekly",
        lastModified: LASTMOD.products,
      }),
    ),
    ...catalogProducts.map((p) =>
      entry(`/products/${p.slug}`, {
        priority: 0.7,
        images: ownImage(p.image),
        lastModified: LASTMOD.products,
      }),
    ),
    ...catalogSpaces.map((s) => entry(`/spaces/${s.slug}`, { priority: 0.6, lastModified: LASTMOD.spaces })),
    ...services.map((s) => entry(`/services/${s.slug}`, { priority: 0.6, lastModified: LASTMOD.services })),
    // Projectpagina's: het lokale bewijs (Jávea, Benissa) — zelfde hoofdbeeld
    // als de pagina zelf (na-foto, anders de eerste galerijfoto).
    ...projects.map((p) =>
      entry(`/projects/${p.slug}`, {
        priority: 0.7,
        images: ownImage(p.afterImage ?? p.gallery[0]),
        lastModified: LASTMOD.projects,
      }),
    ),
  ];

  // Properties come from the CRM — never let a fetch hiccup break the sitemap.
  try {
    const properties = await getPublishedProperties();
    for (const prop of properties) {
      const updated = new Date(prop.updatedAt);
      items.push(
        entry(`/properties/${prop.id}`, {
          priority: 0.6,
          changeFrequency: "weekly",
          ...(Number.isNaN(updated.getTime()) ? {} : { lastModified: updated }),
        }),
      );
    }
  } catch {
    /* CRM unavailable at build — ship the rest of the sitemap regardless. */
  }

  return items;
}
