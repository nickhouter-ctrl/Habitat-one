import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowUpRight, CalendarCheck, MapPin, Navigation } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section } from "@/components/ui/section";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/ui/reveal";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/json-ld";
import { seoAlternates } from "@/lib/seo/alternates";
import { collectionHref } from "@/lib/data/catalog";
import { site } from "@/lib/data/site";

// Lokale landingspagina voor zoekopdrachten als "proveedor de materiales de
// construcción en Xàbia" / "building materials Jávea". Eén sterke pagina per
// taal in plaats van dunne pagina's per dorp (die ziet Google als doorway pages);
// de omliggende plaatsen staan als werkgebied op deze pagina.

const PATH = "/building-materials-javea";
const BASE = "https://www.habitat-one.com";

// Volgorde = belang voor de zoekterm "bouwmaterialen"; namen komen uit products.*.
const RANGE: { id: string; key: string }[] = [
  { id: "wall-panels", key: "collectionWallPanels" },
  { id: "spc-vloeren", key: "collectionSPCFloors" },
  { id: "acrylpanelen", key: "collectionAcrylicPanels" },
  { id: "backer-boards", key: "collectionBackerBoards" },
  { id: "doors", key: "collectionDoors" },
  { id: "sfeerhaarden", key: "collectionFireplaces" },
  { id: "bathroom", key: "collectionBathroom" },
  { id: "verlichting", key: "collectionLighting" },
  { id: "schakelmateriaal", key: "collectionSwitches" },
  { id: "bloempotten", key: "collectionFlowerPots" },
];

// In het Spaans de officiële (Valenciaanse) plaatsnamen, anders de gangbare.
const TOWNS_ES = ["Xàbia/Jávea", "Dénia", "El Poble Nou de Benitatxell", "Moraira", "Teulada", "Benissa", "Calp", "Pedreguer", "Gata de Gorgos", "Ondara", "Orba", "Altea"];
const TOWNS = ["Jávea/Xàbia", "Dénia", "Benitachell", "Moraira", "Teulada", "Benissa", "Calpe", "Pedreguer", "Gata de Gorgos", "Ondara", "Orba", "Altea"];

type Item = { t: string; d: string };
type Faq = { q: string; a: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "localSeo" });
  return {
    alternates: seoAlternates(locale, PATH),
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription"), type: "website", locale },
  };
}

export default async function BuildingMaterialsJaveaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("localSeo");
  const tp = await getTranslations("products");

  const why = t.raw("why") as Item[];
  const audience = t.raw("audience") as Item[];
  const faq = t.raw("faq") as Faq[];
  const range = t.raw("range") as Record<string, string>;
  const towns = locale === "es" ? TOWNS_ES : TOWNS;

  const prefix = locale === "en" ? "" : `/${locale}`;
  const url = `${BASE}${prefix}${PATH}`;

  const faqJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  // WebPage die expliciet over het bedrijf gaat — koppelt de pagina aan de
  // LocalBusiness uit de layout (#business) en aan het werkgebied.
  const pageJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: t("metaTitle"),
    description: t("metaDescription"),
    inLanguage: locale,
    about: { "@id": `${BASE}/#business` },
    isPartOf: { "@id": `${BASE}/#website` },
    spatialCoverage: towns.map((name) => ({ "@type": "Place", name })),
  };

  const bc = breadcrumbJsonLd([
    { name: "Habitat One", url: `${BASE}${prefix}` || BASE },
    { name: t("breadcrumb"), url },
  ]);

  return (
    <>
      <JsonLd data={pageJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={bc} />

      <PageHeader eyebrow={t("eyebrow")} title={t("h1")} intro={t("intro")} image="/site/hero_background.jpg">
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/showroom" className="btn btn-primary">
            {t("ctaVisit")}
            <CalendarCheck className="h-4 w-4" />
          </Link>
          <a href={site.mapUrl} target="_blank" rel="noreferrer" className="btn btn-outline-light">
            {t("ctaDirections")}
            <Navigation className="h-4 w-4" />
          </a>
        </div>
      </PageHeader>

      {/* Waarom */}
      <Section className="bg-cream">
        <Container>
          <Reveal>
            <h2 className="max-w-2xl text-3xl font-medium text-ink md:text-4xl">{t("whyTitle")}</h2>
          </Reveal>
          <StaggerGroup className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {why.map((w) => (
              <StaggerItem key={w.t}>
                <div className="h-full rounded-2xl border border-sand-200 bg-paper p-6">
                  <h3 className="text-lg font-medium text-ink">{w.t}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{w.d}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </Container>
      </Section>

      {/* Assortiment — interne links naar de collecties */}
      <Section className="bg-sand-50">
        <Container>
          <Reveal>
            <h2 className="max-w-2xl text-3xl font-medium text-ink md:text-4xl">{t("rangeTitle")}</h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">{t("rangeIntro")}</p>
          </Reveal>
          <StaggerGroup className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RANGE.map((r) => (
              <StaggerItem key={r.id}>
                <Link
                  href={collectionHref(r.id)}
                  className="group flex h-full flex-col rounded-2xl border border-sand-200 bg-cream p-6 transition-colors hover:border-terracotta-500"
                >
                  <h3 className="flex items-center justify-between gap-3 text-lg font-medium text-ink">
                    {tp(r.key)}
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-terracotta-700 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{range[r.id]}</p>
                </Link>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </Container>
      </Section>

      {/* Voor wie */}
      <Section className="bg-cream">
        <Container>
          <Reveal>
            <h2 className="max-w-2xl text-3xl font-medium text-ink md:text-4xl">{t("audienceTitle")}</h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {audience.map((a) => (
              <Reveal key={a.t}>
                <div className="h-full border-t border-sand-300 pt-5">
                  <h3 className="text-lg font-medium text-ink">{a.t}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{a.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* Werkgebied + bezoek */}
      <Section className="bg-sea-900 text-cream">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-3xl font-medium text-cream md:text-4xl">{t("areaTitle")}</h2>
            <p className="mt-4 leading-relaxed text-cream/80">{t("areaText")}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {towns.map((town) => (
                <li key={town} className="rounded-full border border-cream/20 px-3 py-1 text-sm text-cream/90">
                  {town}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.06}>
            <h2 className="text-3xl font-medium text-cream md:text-4xl">{t("visitTitle")}</h2>
            <p className="mt-4 flex gap-2 leading-relaxed text-cream/80">
              <MapPin className="mt-1 h-4 w-4 shrink-0" />
              <span>{t("visitText")}</span>
            </p>
            <p className="mt-3 text-cream/80">
              <a className="hover:text-cream" href={`tel:${site.phoneHref}`}>{site.phone}</a>
              {" · "}
              <a className="hover:text-cream" href={`mailto:${site.email}`}>{site.email}</a>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/showroom" className="btn btn-primary">
                {t("ctaVisit")}
                <CalendarCheck className="h-4 w-4" />
              </Link>
              <a href={site.mapUrl} target="_blank" rel="noreferrer" className="btn btn-outline-light">
                {t("ctaDirections")}
                <Navigation className="h-4 w-4" />
              </a>
            </div>
          </Reveal>
        </Container>
      </Section>

      {/* FAQ — zichtbaar op de pagina én als FAQPage-schema hierboven */}
      <Section className="bg-cream">
        <Container className="max-w-3xl">
          <Reveal>
            <h2 className="text-3xl font-medium text-ink md:text-4xl">{t("faqTitle")}</h2>
          </Reveal>
          <div className="mt-8 divide-y divide-sand-200 border-y border-sand-200">
            {faq.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium text-ink">
                  <h3>{f.q}</h3>
                  <span className="text-terracotta-700 transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
}
