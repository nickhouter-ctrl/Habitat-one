import { site } from "@/lib/data/site";

// Renders a JSON-LD <script> for structured data (schema.org).
// Server component — the JSON is serialised at render time.
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Structured data is trusted, app-authored content (no user input).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

// Sitewide business identity — used in the root layout so every page carries it.
export const localBusinessJsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  // Bewust geen winkeltype: Habitat One is een experience center voor
  // bouwmaterialen en projecten, geen meubelwinkel (zie ook footer.independence).
  // HomeAndConstructionBusiness = bouw/renovatie-bedrijf; past bij
  // "proveedor de materiales de construcción" zonder winkel- of meubeltype.
  "@type": ["LocalBusiness", "HomeAndConstructionBusiness"],
  "@id": "https://www.habitat-one.com/#business",
  name: "Habitat One",
  alternateName: "Habitat One Xàbia",
  description:
    "Independent building materials supplier and showroom in Xàbia/Jávea (Alicante), Spain. Proveedor de materiales de construcción en Xàbia. Products are supplied under the trade marks of their respective manufacturers. Not affiliated with Habitat International S.A. or the HABITAT furniture retail group.",
  url: "https://www.habitat-one.com",
  image: "https://www.habitat-one.com/opengraph-image",
  logo: "https://www.habitat-one.com/logo-habitat.png",
  email: "hi@habitat-one.com",
  // Uit lib/data/site zodat dit nummer niet los kan raken van de site zelf —
  // Google toont dit als hét bedrijfsnummer, dus een verouderde kopie hier is duur.
  telephone: site.phoneHref,
  priceRange: "€€€",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Camí de la Fontana 3, Locales 2, 3 y 5",
    addressLocality: "Jávea (Xàbia)",
    postalCode: "03730",
    addressRegion: "Alicante",
    addressCountry: "ES",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 38.795,
    longitude: 0.1655,
  },
  // Plaatsen waar klanten vandaan komen — helpt bij "… en Xàbia/Dénia/Moraira".
  areaServed: [
    "Xàbia",
    "Jávea",
    "Dénia",
    "El Poble Nou de Benitatxell",
    "Moraira",
    "Teulada",
    "Benissa",
    "Calp",
    "Pedreguer",
    "Gata de Gorgos",
    "Costa Blanca",
  ].map((name) => ({ "@type": "Place", name })),
  knowsAbout: [
    "Materiales de construcción",
    "Building materials",
    "Flexible stone wall cladding",
    "SPC flooring",
    "Bathroom taps and fittings",
    "Renovation in Spain",
  ],
  // De site draait op zes talen sinds juli 2026.
  knowsLanguage: ["en", "nl", "es", "de", "fr", "zh"],
  // Social/profielen die Google aan dit bedrijf koppelt (alleen echte URL's).
  sameAs: ["https://www.instagram.com/habitatonejavea/"],
  hasMap:
    "https://www.google.com/maps/dir/?api=1&destination=Cam%C3%AD+de+la+Fontana+3%2C+03730+J%C3%A1vea%2C+Alicante%2C+Spain",
};

// Homepage: WebSite-schema met zoekactie (kans op een sitelinks-zoekbox in Google).
export const websiteJsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://www.habitat-one.com/#website",
  url: "https://www.habitat-one.com",
  name: "Habitat One",
  inLanguage: ["en", "nl", "es", "de", "fr", "zh"],
  publisher: { "@id": "https://www.habitat-one.com/#business" },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://www.habitat-one.com/search?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
};

// Breadcrumb-trail voor detailpagina's — helpt breadcrumb-rich-results in de SERP.
export function breadcrumbJsonLd(items: { name: string; url: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}
