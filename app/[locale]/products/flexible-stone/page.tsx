import type { Metadata } from "next";
import { seoAlternates } from "@/lib/seo/alternates";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/json-ld";
import { CollectionLuxuryPage } from "@/components/sections/collection-luxury";
import { FlexibleStoneDocs } from "@/components/sections/flexible-stone-docs";
import { FlexibleStoneStory } from "@/components/sections/flexible-stone-story";
import { FS_FAQ, FS_HERO_SLIDES } from "@/lib/data/flexible-stone-story";

const PATH = "/products/flexible-stone";
const BASE = "https://www.habitat-one.com";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "products" });
  return {
    alternates: seoAlternates(locale, PATH),
    // Merknaam alleen zegt Google weinig: de titel noemt ook wandpanelen + plaats.
    title: t("flexibleStoneMetaTitle"),
    description: t("chapterDescriptionWallPanels"),
  };
}

export default async function FlexibleStonePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tp = await getTranslations("products");
  const tfs = await getTranslations("flexibleStone");

  const prefix = locale === "en" ? "" : `/${locale}`;

  // FAQPage uit precies dezelfde sleutels die <FlexibleStoneStory /> zichtbaar
  // toont (FS_FAQ → flexibleStone.faq.*), zodat schema en pagina gelijk lopen.
  const faqJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: FS_FAQ.map((k) => ({
      "@type": "Question",
      name: tfs(`faq.${k}.q`),
      acceptedAnswer: { "@type": "Answer", text: tfs(`faq.${k}.a`) },
    })),
  };
  const breadcrumb = breadcrumbJsonLd([
    { name: "Home", url: `${BASE}${prefix}` },
    { name: tp("title"), url: `${BASE}${prefix}/products` },
    { name: tp("collectionWallPanels"), url: `${BASE}${prefix}${PATH}` },
  ]);

  return (
    <>
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumb} />
      <CollectionLuxuryPage
        collectionId="wall-panels"
        heroImageOverride={FS_HERO_SLIDES[0]}
        // Echte project- en materiaalfoto's uit de presentatie (okt 2026) als hero.
        heroSlidesOverride={FS_HERO_SLIDES}
        // Het verhaal (wat, waarom, techniek, formaten, plaatsing, toepassingen,
        // collectie, FAQ) en daarna de technische fiche (EN/ES).
        belowProducts={
          <>
            <FlexibleStoneStory />
            <FlexibleStoneDocs />
          </>
        }
      />
    </>
  );
}
