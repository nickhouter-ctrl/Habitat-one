import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { BrandMark } from "@/components/brand-mark";
import { Container, Section } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { BRANDS } from "@/lib/data/brands";

/**
 * De merken die we voeren, als rustige rij logo's onder het assortiment.
 *
 * Elk merk linkt naar waar je die producten vindt: Brauer naar zijn eigen
 * merkpagina, Veoluno en Flex-Surfaces naar hun collectie. Een merk zonder
 * logobestand verschijnt als woordmerk (zie `BrandMark`), zodat de rij niet
 * wacht op aangeleverde artwork.
 */
const MERKEN: { slug: string; href: string; className: string }[] = [
  // Optisch even zwaar: het Brauer-logo is fijn getekend, het Flex-Surfaces-
  // woordmerk zit in een dik blok, en Veoluno is (nog) gezette tekst.
  { slug: "brauer", href: "/brands/brauer", className: "h-8 max-w-[15rem] md:h-10" },
  { slug: "flex-surfaces", href: "/products/flexible-stone", className: "h-6 max-w-[15rem] md:h-7" },
  { slug: "veoluno", href: "/products/all?collection=verlichting", className: "text-xl tracking-[0.3em] text-ink md:text-2xl" },
];

export async function BrandRow() {
  const t = await getTranslations("home");
  return (
    <Section className="bg-paper pb-20 pt-0 md:pb-28">
      <Container>
        <Reveal>
          <p className="text-[0.66rem] font-medium uppercase tracking-[0.32em] text-ink-soft/70">
            {t("brandsEyebrow")}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-16 gap-y-10 border-t border-ink/10 pt-12 md:gap-x-24">
            {MERKEN.map(({ slug, href, className }) => {
              const merk = BRANDS[slug];
              if (!merk) return null;
              return (
                <Link
                  key={slug}
                  href={href}
                  aria-label={merk.name}
                  className="opacity-70 transition-opacity duration-300 hover:opacity-100"
                >
                  <BrandMark brand={merk} size="detail" className={className} />
                </Link>
              );
            })}
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
