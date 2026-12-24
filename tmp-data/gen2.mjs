import fs from "fs";
import { buildBasinCatalog } from "./brauer-basins.mjs";

const D = "tmp-data";
const J = (f) => JSON.parse(fs.readFileSync(`${D}/${f}`, "utf8"));

const products = J("products.json");
const pm = J("product_materials.json");
const ps = J("product_spaces.json");
const pc = J("product_categories.json");
const categories = J("categories.json");
const materials = J("materials.json");
const spaces = J("spaces.json");
const variants = J("product_variants.json");
const variantImages = J("product_variant_images.json");
const wipProjects = J("wip_projects.json");
// Keuzes per product (kleur, maat, hoofddouche, …) voor merkassortimenten.
// Bewust een apart bestand naast product_variants.json: dat kent één as, geen
// foto's, en wordt door de CRM-push in zijn geheel herschreven. Ontbreekt het,
// dan verandert er niets aan de bestaande producten.
const productOptions = fs.existsSync(`${D}/product_options.json`) ? J("product_options.json") : [];
/**
 * VEOLUNO-content per leverancier-SKU: de beschrijvingen en de studio-packshots
 * uit het Veoluno-project (~/projects/Veoluno). Onze verlichting en
 * schakelmateriaal komen bij dezelfde fabriek vandaan; daar staat de content
 * in zes talen en met echte packshots van 1600 px, hier stonden kleine
 * leveranciersfoto's. De namen lopen via `messages/<taal>.json`
 * (products.i18n.<slug>.name), want daar leest de site productnamen.
 */
const veoluno = fs.existsSync(`${D}/veoluno-content.json`) ? J("veoluno-content.json") : {};
const basinCatalog = buildBasinCatalog(J("brauer_meubels.json").onderdelen);
for (const p of basinCatalog.products) {
  if (products.some(existing => existing.id === p.id || existing.slug === p.slug)) {
    throw new Error(`Duplicate derived basin: ${p.slug}`);
  }
  products.push(p);
}
productOptions.push(...basinCatalog.options);
const optionsByProduct = Object.fromEntries(productOptions.map((o) => [o.product_id, o]));
const wipImages = J("wip_images.json");

const clean = (s) => (s == null ? "" : String(s).replace(/\s+/g, " ").trim());
const catById = Object.fromEntries(categories.map((c) => [c.id, c]));

// which product thumbnail files we already downloaded
const prodFiles = fs.existsSync("public/products") ? fs.readdirSync("public/products") : [];
const prodExt = {};
for (const f of prodFiles) {
  const m = f.match(/^(\d+)\.(\w+)$/);
  if (m) prodExt[m[1]] = m[2];
}
// variant images we downloaded
const vFiles = fs.existsSync("public/products/v") ? new Set(fs.readdirSync("public/products/v")) : new Set();
const matFiles = fs.existsSync("public/materials") ? fs.readdirSync("public/materials") : [];
const matExt = {};
for (const f of matFiles) {
  const m = f.match(/^(\d+)\.(\w+)$/);
  if (m) matExt[m[1]] = m[2];
}

function dims(p) {
  const vals = [p.length, p.width, p.height, p.thickness].filter((v) => v != null);
  if (vals.length && vals.every((v) => v === 10)) return null;
  const parts = [];
  if (p.length) parts.push(p.length);
  if (p.width) parts.push(p.width);
  if (p.height) parts.push(p.height);
  const u = p.dimension_unit || "mm";
  if (parts.length >= 2) return parts.join(" × ") + " " + u + (p.thickness && !parts.includes(p.thickness) ? ` · t ${p.thickness} ${u}` : "");
  return null;
}

// ---- PRODUCTS with variants ----
// De collecties die een pagina én een vertaalsleutel hebben. Alleen deze mogen
// van buitenaf (uit het CRM) worden meegegeven.
const COLLECTIONS = new Set([
  "bathroom", "wall-panels", "backer-boards", "accessories", "doors", "door-accessories",
  "bloempotten", "verlichting", "schakelmateriaal", "acrylpanelen", "sfeerhaarden",
  "spc-vloeren",
]);
// Meubels (Caracole/Cornelius) zijn van de site; "furniture" staat daarom niet
// meer in de whitelist. De Brauer-meubelsets die het CRM nog als "furniture"
// aanlevert vallen via de naam-regex ("meubel") automatisch onder badkamer.

// Het KKR-badkamerassortiment (solid surface: baden, wastafels, spiegels,
// douchebakken, accessoires) is van de site: badkamer = Brauer. De KKR-
// acrylpanelen zijn géén badkamerproduct en blijven staan.
const isKkrBadkamer = (p) =>
  !p.brand && /^KKR-/i.test(p.sku ?? "") && p.collection !== "acrylpanelen";

/**
 * Onze eigen assortimenten dragen sinds 24-12-2026 ook een merknaam: de
 * verlichting is VEOLUNO, de Flexible Stone-panelen zijn FLEX-SURFACES. Dat is
 * puur het etiket op de kaart — het CRM blijft de baas: staat daar een merk
 * bij het product, dan wint dat.
 */
const MERK_PER_COLLECTIE = { verlichting: "veoluno", schakelmateriaal: "veoluno", "wall-panels": "flex-surfaces" };

/** Merken met een eigen catalogus (packshots, catalogusnamen, eigen materiaallabels). */
const CATALOGUSMERKEN = new Set(["brauer"]);

function collectionFor(name) {
  const n = name.toLowerCase();
  // SPC-vloeren eerst — eigen collectie. De herkenning blijft óók op "pvc" en
  // "vinyl" staan: zo heten ze nog in oudere brondata en in het CRM (er staat
  // nog een "Vinyl floor UP36007-27"), en die horen in dezelfde collectie te
  // belanden. Alleen de id en de naam zijn SPC geworden.
  if (/spc.?vloer|spc floor|pvc.?vloer|vinyl ?vloer|vinyl floor|pvc floor/.test(n)) return "spc-vloeren";
  // Schakelmateriaal & verlichting eerst — "deurbel-schakelaar" bevat "deur" en zou anders bij doors belanden.
  if (/schakelaar|stopcontact|\bdimmer\b|hotelpaneel|ventilator/.test(n)) return "schakelmateriaal";
  if (/rail-?spot|railprofiel|rail-?connector|pendelstang|wandspot|grondspot|verlichting|lighting/.test(n)) return "verlichting";
  // Golden Ocean magnetic-track-systeem (namen bevatten geen "verlichting"/"lighting").
  if (/magnetic track|track light|floodlight|spotlight|grille light|flexible light|pendant light|power supply|surface-mounted track|track connector|track feed box|wire cover box|led neon strip|led-?strip/.test(n)) return "verlichting";
  if (/fireplace|waterdamp|sfeerhaard|water ?vapou?r/.test(n)) return "sfeerhaarden";
  if (/hinge|scharnier|bisagra/.test(n)) return "door-accessories";
  if (/\bdoor\b|deur|tür|puerta/.test(n)) return "doors";
  // Acryl solid-surface panelen -> eigen categorie (multifunctioneel: wanden, bad, bar, lichtobjecten)
  if (/acryl/.test(n)) return "acrylpanelen";
  // Kleine badkamer-accessoires -> accessoires (vóór de grote-fixture regel)
  if (/mirror|spiegel|towel|handdoek|robe hook|jashaak|paper holder|brush holder|toiletborstel|drainage|\bdrain\b|afvoer|\bsifon\b|button cover|cistern|flush|bathroom tray|bathtub rack|shower set|shower head|\bfaucet\b|\btaps?\b|kraan/.test(n)) return "accessories";
  // Grote badkamer-fixtures -> badkamer
  if (/bathtub|\bbad\b|wash basin|basin|wastafel|wasbak|cabinet|meubel|vanity|shower tray|shower glass|douchebak|toilet|urinal/.test(n)) return "bathroom";
  if (/\bxps\b|backer board|backer-board/.test(n)) return "backer-boards";
  if (/\bboge\b|epocco|bloempot|flower ?pot|planter|plantenpot/.test(n)) return "bloempotten";
  if (/board|travertine|cement|stone|granite|terrazzo|rammed earth/.test(n)) return "wall-panels";
  return "accessories";
}

const imagesByVariant = {};
for (const im of variantImages) {
  if (!vFiles.has(`${im.id}.jpg`)) continue; // only ones we have
  (imagesByVariant[im.variant_id] = imagesByVariant[im.variant_id] || []).push(im);
}
// sort each variant's images: is_primary first, then by type rank (product < cinematic < explainer), then sort_order
const typeRank = { product: 0, cinematic: 1, explainer: 2 };
for (const vid in imagesByVariant) {
  imagesByVariant[vid].sort(
    (a, b) =>
      (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) ||
      (typeRank[a.image_type] ?? 3) - (typeRank[b.image_type] ?? 3) ||
      (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}
// find which variant_image row matches a product's thumbnail_path
const imageByPath = Object.fromEntries(variantImages.map((i) => [i.image_path, i]));

const outProducts = products
  .filter((p) => p.is_active !== false)
  .map((p) => {
    const id = p.id;
    const matSlugs = [...new Set(pm.filter((r) => r.product_id === id).map((r) => (materials.find((m) => m.id === r.material_id) || {}).slug).filter(Boolean))];
    const spaceSlugs = [...new Set(ps.filter((r) => r.product_id === id).map((r) => (spaces.find((s) => s.id === r.space_id) || {}).slug).filter(Boolean))];
    const catSlugs = [...new Set(pc.filter((r) => r.product_id === id).map((r) => (catById[r.category_id] || {}).slug).filter(Boolean))];

    const vs = variants
      .filter((v) => v.product_id === id && v.is_active !== false)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((v) => {
        const imgs = (imagesByVariant[v.id] || []).filter((i) => i.image_type !== "explainer").map((i) => `/products/v/${i.id}.jpg`);
        return { id: v.id, name: clean(v.variant_name) || null, colorHex: v.color_hex || null, sku: clean(v.sku_suffix) || null, images: imgs };
      })
      .filter((v) => v.images.length > 0);

    // card image: prefer the row matching thumbnail_path (downloaded to /products/v/{id}.jpg), then the local /products/{id}.jpg, then first variant image
    let cardImage = null;
    if (p.thumbnail_path && imageByPath[p.thumbnail_path] && vFiles.has(`${imageByPath[p.thumbnail_path].id}.jpg`)) {
      cardImage = `/products/v/${imageByPath[p.thumbnail_path].id}.jpg`;
    } else if (prodExt[id]) {
      cardImage = `/products/${id}.${prodExt[id]}`;
    } else if (vs.length && vs[0].images.length) {
      cardImage = vs[0].images[0];
    } else if (typeof p.image_url === "string" && p.image_url) {
      // merkproducten: foto uit de CRM-bucket (Supabase), geen lokaal bestand
      cardImage = p.image_url;
    }

    // Een expliciet meegegeven collectie wint van de naam-regex. De whitelist
    // is niet optioneel: een typefout zou een collectie opleveren zonder
    // pagina en zonder vertaalsleutel, en dan klapt de render.
    const collection = COLLECTIONS.has(clean(p.collection)) ? clean(p.collection) : collectionFor(clean(p.name));
    const brand = clean(p.brand) ? clean(p.brand).toLowerCase() : (MERK_PER_COLLECTIE[collection] ?? null);
    const vl = veoluno[clean(p.sku)] ?? null;
    const vlBeeld = vl?.images?.length ? vl.images : null;

    return {
      id,
      name: clean(p.name),
      slug: p.slug,
      sku: clean(p.sku) || null,
      short: clean(p.short_description) || null,
      description: vl?.descriptions?.en || clean(p.description) || null,
      descriptionI18n: vl?.descriptions ?? ((p.description_i18n && typeof p.description_i18n === "object") ? p.description_i18n : null),
      additionalSizes: Array.isArray(p.additional_sizes) ? p.additional_sizes.filter((x) => typeof x === "string" && x.trim()) : null,
      image: vlBeeld ? vlBeeld[0] : cardImage,
      featured: !!p.featured,
      dimensions: dims(p) || (() => {
        const sd = p.short_description ? String(p.short_description).trim() : "";
        if (!sd || !/\d/.test(sd)) return null;
        // accept the short_description as "dimensions" only when it is purely numeric/dimensional (no words)
        const stripped = sd.replace(/mm|cm/gi, "").replace(/\s+/g, " ").trim();
        return /^[\d\s*x×.,()·/-]+$/.test(stripped) ? clean(sd) : null;
      })(),
      // Catalogusmerken: geen materiaallabel ("solid surface") uit oude koppelingen.
      // Onze eigen producten houden hun materialen — daar filtert de bezoeker op.
      materials: CATALOGUSMERKEN.has(brand) ? [] : matSlugs,
      spaces: spaceSlugs,
      categories: catSlugs,
      collection,
      brand,
      availability: p.availability === "stock" ? "stock" : null,
      series: clean(p.series) || null,
      // Het producttype zoals de leverancier het noemt (wastafelkranen,
      // douchegoten, badkamermeubels) — het filter op de merkpagina.
      productType: clean(p.product_type) || null,
      optionAxes: optionsByProduct[id]?.axes ?? null,
      // alle uitvoerings-SKU's, voor de "vanaf"-prijs op de kaart (prijzen komen live uit het CRM)
      variantSkus: optionsByProduct[id]?.combinations?.length ? [...new Set(optionsByProduct[id].combinations.map((c) => c.sku).filter(Boolean))] : null,
      variants: vlBeeld && vs.length === 1 ? [{ ...vs[0], images: vlBeeld }] : vs,
    };
  });


// ---- Verlichting-families: kleur-/vermogen-versies samengevoegd tot één product ----
// Golden Ocean magnetic-track (GO-MG-*) + de GL-grondspots worden gebundeld zoals de
// meubel-families: elke variant draagt `piece` (vermogen/lengte/type) en/of `colour`,
// zodat de productpagina een maat- + kleurkeuze toont i.p.v. 62 losse kaarten.
// Leveranciersinfo (naam + inkoopprijs) wordt uit alle omschrijvingen gestript.
const stripSupplier = (t) => (t ? t.replace(/\s*Leverancier:.*$/i, "").trim() : t);
const specTokenDrop = (t) => /^\d+(?:×\d+)?\s*W$/.test(t) || /mm/.test(t) || /^\d+\s*m$/.test(t);
const familyText = (t) => {
  const c = stripSupplier(t);
  if (!c) return c;
  return c
    .split(" — ")
    .map((seg, i) => (i === 0 ? seg : seg.split(" · ").filter((tok) => !specTokenDrop(tok.trim())).join(" · ")))
    .filter((seg) => seg.trim().length)
    .join(" — ")
    .replace(/\s*—\s*$/, "");
};
const specDim = (t) => stripSupplier(t)?.match(/\d+(?:[.,]\d+)?\s*×\s*\d+[^·.]*mm/)?.[0]?.trim() ?? null;
const VAR_HEX = { White: "#f4f4f2", Black: "#1c1c1c" };
const W = (n) => `${n} W`;
const FAM_RULES = [
  { re: /^GO-MG-F(\d+)W-(White|Black)$/, fam: "Magnetic track floodlight", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-GF(\d+)W-(White|Black)$/, fam: "Magnetic track honeycomb grille light", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-G(\d+)W-(White|Black)$/, fam: "Magnetic track grille light", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-ZF(\d+)W-(White|Black)$/, fam: "Magnetic track folding floodlight", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-ZGF(\d+)W-(White|Black)$/, fam: "Magnetic track folding honeycomb grille", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-ZG(\d+)W-(White|Black)$/, fam: "Magnetic track folding grille light", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-S10W2$/, fam: "Magnetic track double spotlight", piece: () => "2×10 W", col: () => "White/Black" },
  { re: /^GO-MG-S(\d+)W-(White|Black)$/, fam: "Magnetic track spotlight", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-RG10W-(White|Black)$/, fam: "Magnetic track flexible light", piece: () => "10 W · 1 m", col: (m) => m[1] },
  { re: /^GO-MG-RG20W-(White|Black)$/, fam: "Magnetic track flexible light", piece: () => "20 W · 2 m", col: (m) => m[1] },
  { re: /^GO-MG-D(\d+)W-(White|Black)$/, fam: "Magnetic track pendant light", piece: (m) => W(m[1]), col: (m) => m[2] },
  { re: /^GO-MG-P(\d+)W-220V$/, fam: "Power supply 220V \u2192 DC48V", piece: (m) => W(m[1]), col: () => "White/Black" },
  { re: /^GO-MG-T4327-(\d)m-(White|Black)$/, fam: "Ultra thin surface-mounted track", piece: (m) => `${m[1]} m`, col: (m) => m[2] },
  { re: /^GO-MG-MZ-I-(White|Black)$/, fam: "Track connector", piece: () => "I", col: (m) => m[1] },
  { re: /^GO-MG-MZ-L-(White|Black)$/, fam: "Track connector", piece: () => "L", col: (m) => m[1] },
  { re: /^GO-MG-MZ-L2-(White|Black)$/, fam: "Track connector", piece: () => "Corner L2", col: (m) => m[1] },
  { re: /^GO-MG-MZ-T-(White|Black)$/, fam: "Track connector", piece: () => "T", col: (m) => m[1] },
  { re: /^GO-MG-MZ-CL-(White|Black)$/, fam: "Track connector", piece: () => "Vertical L", col: (m) => m[1] },
  { re: /^GO-MG-ZXH-(White|Black)$/, fam: "Wire cover box", piece: null, col: (m) => m[1] },
  { re: /^GO-MG-DDH-(White|Black)$/, fam: "Track feed box 5A", piece: null, col: (m) => m[1] },
  // 220V LED-neonstrips (Golden Ocean, GOV260824): per lichtrichting één product, maat als keuze.
  { re: /^GO-(\d{2})(\d{2})B?-SIDE-220V$/, fam: "LED neon strip 220V side lit", piece: (m) => `${+m[1]}×${+m[2]} mm`, col: null },
  { re: /^GO-1616-220V$/, fam: "LED neon strip 220V side lit", piece: () => "16×16 mm", col: null },
  { re: /^GO-(\d{2})(\d{2})-FRONT-220V$/, fam: "LED neon strip 220V front lit", piece: (m) => `${+m[1]}×${+m[2]} mm`, col: null },
  { re: /^GL-022$/, fam: "Grondspot LED IP65", piece: () => "3 W", col: null },
  // GL-023 and GL-024 are round spots with their own photos and dimensions.
  // Keep them as separate products; retain the existing family URL for GL-022.
];
const famSlug = (name) => name.toLowerCase().replace(/[×\u2192]/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const famMembers = new Map();
for (const p of outProducts) {
  const rule = p.sku ? FAM_RULES.find((r) => r.re.test(p.sku)) : null;
  if (!rule) continue;
  const m = p.sku.match(rule.re);
  (famMembers.get(rule.fam) ?? famMembers.set(rule.fam, []).get(rule.fam)).push({
    p,
    piece: rule.piece ? rule.piece(m) : null,
    colour: rule.col ? rule.col(m) : null,
  });
}
function buildFamily(fam) {
  const members = [...famMembers.get(fam)].sort(
    (a, b) =>
      (parseFloat(a.piece ?? "") || 0) - (parseFloat(b.piece ?? "") || 0) ||
      String(a.piece).localeCompare(String(b.piece)) ||
      String(a.colour).localeCompare(String(b.colour)),
  );
  const first = members[0].p;
  const i18nSrc = first.descriptionI18n;
  const uniq = (xs) => [...new Set(xs)];
  return {
    id: first.id,
    name: fam,
    slug: famSlug(fam),
    sku: null,
    short: null,
    description: familyText(first.description),
    descriptionI18n: i18nSrc
      ? Object.fromEntries(Object.entries(i18nSrc).map(([k, v]) => [k, familyText(v)]))
      : null,
    additionalSizes: null,
    availability: members.some((x) => x.p.availability === "stock") ? "stock" : null,
    image: (members.find((x) => x.colour === "Black") ?? members[0]).p.image ?? first.image,
    featured: members.some((x) => x.p.featured),
    dimensions: null,
    materials: uniq(members.flatMap((x) => x.p.materials)),
    spaces: uniq(members.flatMap((x) => x.p.spaces)),
    categories: uniq(members.flatMap((x) => x.p.categories)),
    collection: first.collection,
    // Een samengevoegde familie houdt het merk van haar leden — anders raakt
    // juist de kaart met meerdere uitvoeringen haar merknaam kwijt.
    brand: first.brand ?? null,
    variants: members.map(({ p: sp, piece, colour }) => ({
      id: sp.id * 10 + 1,
      name: [piece, colour].filter(Boolean).join(" \u2013 ") || null,
      colorHex: colour ? (VAR_HEX[colour] ?? null) : null,
      sku: sp.sku,
      images: sp.variants[0]?.images?.length ? sp.variants[0].images : sp.image ? [sp.image] : [],
      dim: specDim(sp.description) ?? sp.dimensions ?? null,
      ...(piece ? { piece } : {}),
      ...(colour ? { colour } : {}),
    })).filter((v) => v.images.length),
  };
}
const familyEmitted = new Set();
const finalProducts = [];
for (const p of outProducts.filter((p) => !isKkrBadkamer(p))) {
  const rule = p.sku ? FAM_RULES.find((r) => r.re.test(p.sku)) : null;
  if (!rule) { finalProducts.push(p); continue; }
  if (familyEmitted.has(rule.fam)) continue;
  familyEmitted.add(rule.fam);
  finalProducts.push(buildFamily(rule.fam));
}

fs.mkdirSync("lib/data", { recursive: true });
fs.writeFileSync(
  "lib/data/products.generated.ts",
  `// AUTO-GENERATED from the Habitat One catalog. Do not edit by hand. (tmp-data/gen2.mjs)
export interface ProductVariant {
  id: number;
  name: string | null;
  colorHex: string | null;
  sku: string | null;
  images: string[];
  dim?: string | null;
  piece?: string | null;
  colour?: string | null;
}
export interface OptionAxisValue {
  value: string;
  label: string;
  image?: string | null;
}
export interface OptionAxis {
  key: string;
  label: string;
  values: OptionAxisValue[];
}
export interface CatalogProduct {
  id: number;
  name: string;
  slug: string;
  sku: string | null;
  short: string | null;
  description: string | null;
  descriptionI18n: { nl?: string; de?: string; en?: string; es?: string; fr?: string; zh?: string } | null;
  additionalSizes: string[] | null;
  /** "stock" = uit voorraad leverbaar (sneller dan bestelartikelen). */
  availability?: "stock" | null;
  image: string | null;
  images?: string[] | null;
  featured: boolean;
  dimensions: string | null;
  materials: string[];
  spaces: string[];
  categories: string[];
  /** Merk-slug (zie lib/data/brands.ts); null = eigen assortiment. */
  brand?: string | null;
  series?: string | null;
  productType?: string | null;
  /** Keuze-assen; alleen gevuld voor producten met uitvoeringen. */
  optionAxes?: OptionAxis[] | null;
  /** SKU's van alle uitvoeringen (merkproducten) — voor de "vanaf"-prijs. */
  variantSkus?: string[] | null;
  collection: "bathroom" | "wall-panels" | "backer-boards" | "accessories" | "doors" | "door-accessories" | "bloempotten" | "verlichting" | "schakelmateriaal" | "acrylpanelen" | "sfeerhaarden" | "spc-vloeren";
  variants: ProductVariant[];
}

export const catalogProducts: CatalogProduct[] = ${JSON.stringify(finalProducts, null, 2)};
`,
);

// De combinaties (welke keuze hoort bij welke artikelcode) gaan in een EIGEN
// bestand. Met een merkassortiment zijn dat er duizenden; in
// products.generated.ts zou elke pagina die meedragen, terwijl alleen de
// productpagina ze nodig heeft — en die geeft er maar één product van door.
fs.writeFileSync(
  "lib/data/product-options.generated.ts",
  `// AUTO-GENERATED. Do not edit by hand. (tmp-data/gen2.mjs)
export interface ProductCombination {
  sku: string;
  options: Record<string, string>;
  image?: string | null;
  /** Extra foto's (sfeer, detail) na de hoofdfoto. */
  images?: string[] | null;
  /** Technische tekening (PDF) van deze uitvoering. */
  drawing?: string | null;
  /** De tekening als afbeelding, voor in de galerij. */
  drawingImage?: string | null;
  dim?: string | null;
  /** Leverbaarheid van deze uitvoering: "stock" = uit voorraad, "order_only" = op bestelling. */
  availability?: "stock" | "order_only" | null;
  /** Vanaf welke datum (ISO) de uitvoering uit voorraad leverbaar is, bv. "2027-02-01". */
  availableFrom?: string | null;
}
export const productCombinations: Record<number, ProductCombination[]> = ${JSON.stringify(
    Object.fromEntries(productOptions.map((o) => [o.product_id, o.combinations ?? []])),
    null,
    2,
  )};
`,
);

// ---- Brauer-meubelonderdelen voor de samenstel-pagina ----
{
  const meubels = fs.existsSync(`${D}/brauer_meubels.json`) ? J("brauer_meubels.json") : { onderdelen: [], kleuren: {} };
  fs.writeFileSync(
    "lib/data/brauer-meubels.generated.ts",
    `// AUTO-GENERATED. Do not edit by hand. (tmp-data/gen2.mjs)
export type MeubelType = "Onderkast" | "Bijkast" | "Hoge kast" | "Fonteinkast" | "Fonteinbak" | "Wastafel" | "Topblad" | "Waskom" | "Meubelgreep" | "Front" | "Spiegel" | "Spiegelkast" | "Afvoerplug" | "Sifon";
export interface MeubelOnderdeel {
  type: MeubelType;
  serie: string;
  product: string;
  code: string;
  sku: string;
  kleur: string | null;
  breedte: string | null;
  uitvoering: string | null;
  positie: string | null;
  vorm: string | null;
  wasbakken: string | null;
  kraangat: string | null;
  lades: string | null;
  uitsparingen: string | null;
  image: string | null;
  images: string[] | null;
  drawing: string | null;
}
// Als JSON-string geparsed: een letterlijke array van duizenden objecten laat TypeScript
// een te complex uniontype afleiden.
export const meubelOnderdelen: MeubelOnderdeel[] = JSON.parse(${JSON.stringify(JSON.stringify(meubels.onderdelen))});
/** Kleurstaal per meubelkleur (packshot van een onderkast in die kleur). */
export const meubelKleuren: Record<string, string> = ${JSON.stringify(meubels.kleuren)};
`,
  );
}

// ---- materials / spaces / categories (unchanged structure) ----
const matsOut = materials
  .filter((m) => m.is_active !== false)
  .map((m) => {
    const i18n = (m.name_i18n && typeof m.name_i18n === "object") ? m.name_i18n : null;
    // image_path uit json wint; anders bestaand bestand op id
    const explicitImg = typeof m.image_path === "string" && m.image_path ? `/materials/${m.image_path}` : null;
    const idImg = matExt[m.id] ? `/materials/${m.id}.${matExt[m.id]}` : null;
    return {
      id: m.id,
      name: clean(m.name),
      nameI18n: i18n,
      slug: m.slug,
      description: clean(m.description) || null,
      image: explicitImg || idImg,
    };
  });
fs.writeFileSync(
  "lib/data/materials.generated.ts",
  `// AUTO-GENERATED
export interface CatalogMaterial { id: number; name: string; nameI18n: { nl: string; de: string; en: string; es: string } | null; slug: string; description: string | null; image: string | null; }
export const catalogMaterials: CatalogMaterial[] = ${JSON.stringify(matsOut, null, 2)};
`,
);

const catFiles = fs.existsSync("public/categories") ? fs.readdirSync("public/categories") : [];
const catExt = {};
for (const f of catFiles) {
  const m = f.match(/^(\d+)\.(\w+)$/);
  if (m) catExt[m[1]] = m[2];
}
const spaceImgByCatSlug = {};
for (const c of categories) if (catExt[c.id]) spaceImgByCatSlug[c.slug] = `/categories/${c.id}.${catExt[c.id]}`;
const spacesOut = spaces
  .filter((s) => s.is_active !== false)
  .map((s) => ({ id: s.id, name: clean(s.name), slug: s.slug, environment: s.environment, image: spaceImgByCatSlug[s.slug] || null }));
fs.writeFileSync(
  "lib/data/spaces.generated.ts",
  `// AUTO-GENERATED
export interface CatalogSpace { id: number; name: string; slug: string; environment: string; image: string | null; }
export const catalogSpaces: CatalogSpace[] = ${JSON.stringify(spacesOut, null, 2)};
`,
);
const catImagesOut = categories.filter((c) => catExt[c.id]).map((c) => ({ id: c.id, name: clean(c.name), slug: c.slug, parent_id: c.parent_id, image: `/categories/${c.id}.${catExt[c.id]}` }));
fs.writeFileSync(
  "lib/data/categories.generated.ts",
  `// AUTO-GENERATED
export interface CatalogCategory { id: number; name: string; slug: string; parent_id: number | null; image: string; }
export const catalogCategories: CatalogCategory[] = ${JSON.stringify(catImagesOut, null, 2)};
`,
);

// ---- PROJECTS from wip_projects + wip_images ----
const wipImgFiles = fs.existsSync("public/projects/wip") ? new Set(fs.readdirSync("public/projects/wip")) : new Set();
const wipImgByProj = {};
for (const im of wipImages) {
  if (!wipImgFiles.has(`${im.id}.jpg`)) continue;
  (wipImgByProj[im.wip_project_id] = wipImgByProj[im.wip_project_id] || []).push(im);
}
for (const pid in wipImgByProj) {
  wipImgByProj[pid].sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || (a.sort_order ?? 0) - (b.sort_order ?? 0));
}
function relForProject(p) {
  // hand-pick a couple of relevant product slugs by keyword
  const t = `${p.title} ${p.description}`.toLowerCase();
  const picks = new Set();
  if (/flexible stone|stone|montgo|villa/.test(t)) ["travertine", "italian-travertine-", "linear-travertine", "rockface-stone"].forEach((s) => picks.add(s));
  if (/bathroom|bath/.test(t)) ["bathtub-white", "wall-hung-toilet-white", "wash-basin-600-400-145-1765881448593"].forEach((s) => picks.add(s));
  if (/wood|wooden/.test(t)) ["charcoal-burnt-wood-board", "poly-wood-board", "ancient-wood-board-"].forEach((s) => picks.add(s));
  if (/cement|concrete|contemporary|modern/.test(t)) ["ando-cement-", "zen-ando-cement-board", "concrete-board-"].forEach((s) => picks.add(s));
  return [...picks].slice(0, 6);
}
const outProjects = wipProjects
  .filter((p) => p.is_active !== false && p.status !== "draft")
  .sort((a, b) => (b.completion_date || "").localeCompare(a.completion_date || "") || b.id - a.id)
  .map((p) => {
    const imgs = wipImgByProj[p.id] || [];
    const results = imgs.filter((i) => i.image_tag === "result");
    const renos = imgs.filter((i) => i.image_tag === "renovation");
    const after = (results[0] || imgs[0] || {}).id;
    const before = (renos[0] || results[results.length - 1] || imgs[imgs.length - 1] || {}).id;
    // gallery = one ascending timeline: before/construction photos (renovation, by sort_order),
    // then progress/result photos and renders (result, by sort_order). All images, no cap.
    const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0);
    const galleryImgs = [...[...renos].sort(bySort), ...[...results].sort(bySort)];
    return {
      id: p.id,
      slug: p.slug,
      title: clean(p.title) || `Project ${p.id}`,
      summary: clean(p.meta_description) || clean(p.description).slice(0, 180),
      description: clean(p.description),
      location: clean(p.project_location) || "Costa Blanca, Spain",
      type: clean(p.project_type) || "Renovation",
      style: clean(p.architectural_style) || null,
      rooms: p.number_of_rooms || null,
      durationDays: p.project_duration || null,
      year: p.completion_date ? new Date(p.completion_date).getFullYear() : new Date(p.created_at).getFullYear(),
      featured: !!p.featured,
      beforeImage: before ? `/projects/wip/${before}.jpg` : null,
      afterImage: after ? `/projects/wip/${after}.jpg` : null,
      gallery: galleryImgs.map((i) => `/projects/wip/${i.id}.jpg`),
      // related_products in wip_projects overrides the keyword guess ([] = show no materials)
      products: Array.isArray(p.related_products) ? p.related_products : relForProject(p),
    };
  });
fs.writeFileSync(
  "lib/data/projects.generated.ts",
  `// AUTO-GENERATED from wip_projects/wip_images. (tmp-data/gen2.mjs)
export interface CatalogProject {
  id: number;
  slug: string;
  title: string;
  summary: string;
  description: string;
  location: string;
  type: string;
  style: string | null;
  rooms: number | null;
  durationDays: number | null;
  year: number;
  featured: boolean;
  beforeImage: string | null;
  afterImage: string | null;
  gallery: string[];
  products: string[];
}
export const catalogProjects: CatalogProject[] = ${JSON.stringify(outProjects, null, 2)};
`,
);

console.log("products:", finalProducts.length, "| with image:", finalProducts.filter((p) => p.image).length, "| with >1 colour variant:", finalProducts.filter((p) => p.variants.length > 1).length);
console.log("projects:", outProjects.length, outProjects.map((p) => `${p.slug}(b:${!!p.beforeImage} a:${!!p.afterImage} g:${p.gallery.length})`).join(", "));
