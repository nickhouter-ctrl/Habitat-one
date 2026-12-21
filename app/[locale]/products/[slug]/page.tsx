import type { Metadata } from "next";
import { brandOf } from "@/lib/data/brands";
import { productName, term } from "@/lib/data/catalog-i18n";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import {
  getTranslations,
  getMessages,
  setRequestLocale,
} from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BackLink } from "@/components/ui/back-link";
import { ProductCard } from "@/components/cards/product-card";
import { ProductDetailLayout } from "@/components/product-detail-layout";
import { productCombinations } from "@/lib/data/product-options.generated";
import type { BasinAccessory } from "@/lib/data/basin-accessories";
import { ProductDocuments } from "@/components/product-documents";
import { FlexibleStonePanel } from "@/components/sections/flexible-stone-panel";
import { flexibleStoneDatasheet, getProductDocs, type DocLocale } from "@/lib/data/product-docs";
import { CtaBanner } from "@/components/sections/cta-banner";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/json-ld";
import { seoAlternates } from "@/lib/seo/alternates";
import {
  catalogProducts,
  collectionHref,
  getProductBySlug,
  getProductMedia,
  materialName,
  relatedProducts,
  productImages,
} from "@/lib/data/catalog";

export function generateStaticParams() {
  return catalogProducts.map((p) => ({ slug: p.slug }));
}

async function productI18n(
  locale: string,
  slug: string,
): Promise<{ name?: string; short?: string; description?: string }> {
  const m = (await getMessages({ locale })) as Record<string, unknown>;
  const products = (m.products as Record<string, unknown>) ?? {};
  const i18n =
    (products.i18n as Record<string, { name?: string; short?: string; description?: string }>) ?? {};
  return i18n[slug] ?? {};
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = getProductBySlug(slug);
  if (!p) return { title: "Product" };
  const tr = await productI18n(locale, slug);
  // Flexible Stone (wall-panels) names stay English in every locale.
  // Zonder eigen vertaling gaat de (Nederlandse) Brauer-naam door het
  // woordenboek — anders stond er Nederlands in de Spaanse <title>.
  const enName = p.collection === "wall-panels" ? p.name : tr.name ?? productName(p.name, locale);
  let title = enName;
  let desc = tr.short ?? tr.description ?? p.short ?? p.description ?? undefined;
  // Flexible Stone: `short`/`description` uit de catalogus zijn vaak alleen een
  // maat ("3000mmx600mm") — dat werd de snippet. Zonder eigen vertaalde
  // beschrijving een echte titel + description, met de maat erin.
  const panelSize = p.collection === "wall-panels" && !tr.description ? panelSizeOf(p.short, p.description) : null;
  if (panelSize) {
    const t = await getTranslations({ locale, namespace: "products" });
    title = t("panelMetaTitle", { name: enName });
    desc = t("panelMetaDescription", { name: enName, size: panelSize });
  }
  // Per-product social image (relative paths resolve against metadataBase;
  // Brauer photos are absolute Supabase URLs and pass through as-is).
  const ogImages = p.image ? [{ url: p.image, alt: enName }] : undefined;
  return {
    title,
    description: desc,
    alternates: seoAlternates(locale, `/products/${slug}`),
    openGraph: { title, description: desc, type: "website", url: `/products/${slug}`, images: ogImages },
    twitter: { card: "summary_large_image", title, description: desc, images: p.image ? [p.image] : undefined },
  };
}

/** Maat/maten ("3000mmx600mm", "1200*600", "1200 × 600 mm") uit het eerste
 *  catalogusveld dat er een heeft, genormaliseerd naar "3000 × 600 mm" (meer
 *  formaten: "2940 × 970 / 3060 × 1180 mm"); null als er geen maat in staat. */
function panelSizeOf(...fields: (string | null | undefined)[]): string | null {
  for (const f of fields) {
    const sizes = [...(f ?? "").matchAll(/(\d{3,4})\s*(?:mm)?\s*[x×*]\s*(\d{3,4})/gi)].map((m) => `${m[1]} × ${m[2]}`);
    if (sizes.length) return `${[...new Set(sizes)].join(" / ")} mm`;
  }
  return null;
}

const collectionKey = {
  bathroom: "collectionBathroom",
  "wall-panels": "collectionWallPanels",
  "backer-boards": "collectionBackerBoards",
  accessories: "collectionAccessories",
  doors: "collectionDoors",
  "door-accessories": "collectionDoorAccessories",
  bloempotten: "collectionFlowerPots",
  verlichting: "collectionLighting",
  schakelmateriaal: "collectionSwitches",
  acrylpanelen: "collectionAcrylicPanels",
  sfeerhaarden: "collectionFireplaces",
  "spc-vloeren": "collectionSPCFloors",
} as const;

const collectionIdentifierPrefix: Record<string, string> = {
  "wall-panels": "Flexible Stone",
  "backer-boards": "XPS · Backer Boards",
  bathroom: "Brauer · Bathroom",
  doors: "Flexible Stone · Doors",
  accessories: "Brauer · Accessories",
  "door-accessories": "Door details",
  bloempotten: "Garden · Planters",
  verlichting: "Lighting",
  schakelmateriaal: "Switches",
  acrylpanelen: "Solid Surface · Acrylic Panels",
  sfeerhaarden: "Ambience · Water Vapour",
  "spc-vloeren": "Flooring · SPC",
};


export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const t = await getTranslations("products");
  const ts = await getTranslations("spaces");
  const tr = await productI18n(locale, slug);
  // Flexible Stone (wall-panels) names stay English in every locale.
  const name =
    product.collection === "wall-panels" ? product.name : tr.name ?? productName(product.name, locale);
  const lead = tr.short ?? product.short ?? null;
  // Product-omschrijvingen bestaan in nl/de/en/es; talen zonder eigen vertaling
  // (fr/zh) vallen terug op Engels vóór de onvertaalde brontekst.
  const i18n = product.descriptionI18n as Record<string, string | undefined> | null | undefined;
  // Vertaling in messages (products.i18n.<slug>.description) gaat vóór de
  // productdata: daar staan SPC, verlichting en sfeerhaarden zonder es/fr/zh.
  const localized = tr.description ?? i18n?.[locale] ?? i18n?.en;
  const description = localized ?? product.description ?? null;

  const related = relatedProducts(product, 8);
  const media = getProductMedia(slug);
  const heroImage = product.image ?? "/site/material_card.jpg";
  // Prefer curated context stills (flexibility USPs etc.); otherwise derive
  // a few from the product's own imagery.
  const contextImages =
    media?.context && media.context.length > 0
      ? media.context
      : productImages(product)
          .filter((src) => src !== heroImage)
          .slice(0, 3);

  const materialList = product.materials
    .map((m) => materialName(m, locale))
    .filter(Boolean);
  const spaceList = product.spaces
    .map((s) => (ts.has(`names.${s}`) ? ts(`names.${s}`) : s))
    .filter(Boolean);

  const collectionLabel = t(collectionKey[product.collection]);
  // Merkproducten: merk · categorie · artikelnummer (geen "Solid surface"-prefix van de eigen collectie).
  const identifier = product.brand
    ? [brandOf(product)?.name ?? product.brand, product.productType ? term(product.productType, locale) : collectionLabel, product.sku].filter(Boolean).join(" · ")
    : `${collectionIdentifierPrefix[product.collection] ?? "Habitat One"} · ${product.sku ?? name}`;
  const backHref = collectionHref(product.collection);

  // Flexible Stone: de technische fiche van het materiaal hoort bij elk paneel.
  const docs = [
    ...(product.collection === "wall-panels" ? [flexibleStoneDatasheet(locale as DocLocale)] : []),
    ...getProductDocs(product.sku, locale as DocLocale),
  ];

  const cprefix = locale === "en" ? "" : `/${locale}`;

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: lead ?? description ?? undefined,
    image: /^https?:\/\//.test(heroImage) ? heroImage : `https://www.habitat-one.com${heroImage}`,
    sku: product.sku ?? undefined,
    category: collectionLabel,
    brand: {
      "@type": "Brand",
      name: brandOf(product)?.name ?? "Habitat One",
    },
    // Moet de URL van *deze* taalversie zijn — anders wijst elke vertaling naar EN.
    url: `https://www.habitat-one.com${cprefix}/products/${slug}`,
  };

  // Home › Range › Collectie › Product — /products is de echte hub, dus die
  // hoort als tussenniveau in het kruimelpad.
  const breadcrumb = breadcrumbJsonLd([
    { name: "Home", url: `https://www.habitat-one.com${cprefix}` },
    { name: t("title"), url: `https://www.habitat-one.com${cprefix}/products` },
    { name: collectionLabel, url: `https://www.habitat-one.com${cprefix}${backHref}` },
    { name, url: `https://www.habitat-one.com${cprefix}/products/${slug}` },
  ]);

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumb} />
      {/* ---- Quiet header — back-link + breadcrumb ---- */}
      <section className="bg-paper pt-24 pb-4 md:pt-28">
        <div className="container-x">
          <BackLink href={backHref} label={collectionLabel} />
        </div>
      </section>

      {/* ---- Main: gallery left, info-rail right ---- */}
      <section
        className="bg-paper pb-20 pt-6 md:pb-28"
        data-chapter={collectionLabel}
      >
        <div className="container-x">
          <ProductDetailLayout
            product={product}
            name={name}
            lead={lead}
            description={description}
            collectionLabel={product.brand === "brauer" ? "BRAUER" : collectionLabel}
            identifier={identifier}
            materialList={materialList}
            spaceList={spaceList}
            variantVideos={media?.videos}
            combinations={productCombinations[product.id]}
            basinAccessories={product.brand === "brauer" && product.productType === "Waskommen"
              ? catalogProducts.filter(p => p.brand === "brauer" && ["Klikwaste", "Design sifon", "Design sifon compact"].includes(p.name))
                .map(p => ({ slug: p.slug, name: p.name, kind: p.name === "Klikwaste" ? "waste" : "siphon", combinations: productCombinations[p.id] ?? [] } satisfies BasinAccessory))
              : undefined}
            inStock={product.availability === "stock"}
            labels={{
              aboutThisProduct: t("aboutThisProduct"),
              specifications: t("specifications"),
              availableColours: t("availableColours"),
              availableSizes: t("availableSizes"),
              elements: t("elements"),
              sku: t("sku"),
              dimensions: t("dimensions"),
              holeDimensions: t("holeDimensions"),
              drawing: t("drawing"),
              inStock: t("inStock"),
              availableFrom: t("availableFrom", { date: "{date}" }),
              onOrder: t("onOrder"),
              materials: t("materials"),
              space: t("space"),
              enquire: t("enquire"),
              addToQuote: t("addToQuote"),
              inQuote: t("inQuote"),
              bookAppointment: t("bookAppointment"),
              noImage: t("noImage"),
            }}
          />
        </div>
      </section>

      {/* ---- Documents & downloads (technical drawings + install guides) ---- */}
      <ProductDocuments
        docs={docs}
        labels={{
          title: t("docsTitle"),
          lead: t("docsLead"),
          drawing: t("docDrawing"),
          installation: t("docInstallation"),
          datasheet: t("docDatasheet"),
        }}
      />

      {/* ---- Context / in-situ stills (landscape) ---- */}
      {contextImages.length > 0 && (
        <section className="bg-background py-16 md:py-24" data-chapter={t("gallery")}>
          <div className="container-x">
            <div
              className={`grid grid-cols-1 gap-6 md:gap-8 ${
                contextImages.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"
              }`}
            >
              {contextImages.map((src, i) => (
                <div
                  key={`${src}-${i}`}
                  className={`relative overflow-hidden bg-sand-100 ${
                    contextImages.length === 3 ? "aspect-[4/3]" : "aspect-[16/10]"
                  }`}
                >
                  <Image
                    src={src}
                    alt={name}
                    fill
                    sizes={contextImages.length === 3 ? "(max-width:768px) 100vw, 33vw" : "(max-width:768px) 100vw, 50vw"}
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---- Flexible Stone: sfeerbeelden van de textuurfamilie + fabrieksstalen ---- */}
      {product.collection === "wall-panels" && <FlexibleStonePanel slug={slug} name={name} />}

      {/* ---- Related products / similar plates ---- */}
      {related.length > 0 && (
        <section
          className="border-t border-ink/10 bg-paper py-20 md:py-28"
          data-chapter={t("related")}
        >
          <div className="container-x">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-ink-soft">
                  {t("eyebrow")}
                </p>
                <h2 className="mt-4 text-3xl font-medium leading-[1.06] tracking-[-0.018em] text-ink md:text-4xl">
                  {t("related")}
                </h2>
              </div>
              <Link
                href={backHref}
                className="inline-flex items-center gap-2 text-[0.72rem] font-medium uppercase tracking-[0.18em] text-ink underline underline-offset-[6px] decoration-ink/25 hover:decoration-ink"
              >
                {collectionLabel}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} noImageLabel={t("noImage")} />
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBanner image={heroImage} />
    </>
  );
}
