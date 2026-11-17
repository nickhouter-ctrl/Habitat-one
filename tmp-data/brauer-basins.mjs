// Publish existing CRM basin variants from the furniture export. Washbasins and
// all other furniture components remain exclusively in the configurator.
// Model names/materials: BRAUER meubelprogramma price list, 09-02-2026.
const MODELS = {
  BO: ["Bowl", "ceramic"], CC: ["Circle", "ceramic"],
  CL: ["Cloud", "ceramic"], DE: ["Dew", "ceramic"],
  DW: ["Dawn", "ceramic"], FJ: ["Fjord", "ceramic"],
  IC: ["Ice", "ceramic"], LG: ["Lagoon", "ceramic"],
  ML: ["Molten", "basalt"], PE: ["Peak", "ceramic"],
  SK: ["Sky", "ceramic"], VX: ["Vortex", "Fine Stone"],
  WI: ["Wind", "ceramic"],
};

function description(model, material) {
  const materials = {
    ceramic: { nl: "keramiek", en: "ceramic", de: "Keramik", es: "cerámica", fr: "céramique", zh: "陶瓷" },
    basalt: { nl: "natuursteen basalt", en: "natural basalt stone", de: "Basalt-Naturstein", es: "piedra natural de basalto", fr: "pierre naturelle de basalte", zh: "天然玄武岩" },
    "Fine Stone": Object.fromEntries(["nl", "en", "de", "es", "fr", "zh"].map(l => [l, "Fine Stone"])),
  }[material];
  return {
    nl: `De BRAUER ${model} is een opbouwwaskom van ${materials.nl}. Kies de gewenste uitvoering en voeg naar wens een klikwaste en sifon in een eigen kleur toe.`,
    en: `The BRAUER ${model} is a countertop basin made of ${materials.en}. Choose your version and optionally add a click-clack waste and siphon in your preferred finishes.`,
    de: `Das BRAUER ${model} ist ein Aufsatzbecken aus ${materials.de}. Wählen Sie Ihre Ausführung und ergänzen Sie auf Wunsch ein Click-Clack-Ablaufventil und einen Siphon in den gewünschten Farben.`,
    es: `El BRAUER ${model} es un lavabo sobre encimera de ${materials.es}. Elige tu versión y añade, si lo deseas, una válvula click-clack y un sifón en los acabados que prefieras.`,
    fr: `La BRAUER ${model} est une vasque à poser en ${materials.fr}. Choisissez votre version et ajoutez, si vous le souhaitez, une bonde clic-clac et un siphon dans les finitions de votre choix.`,
    zh: `BRAUER ${model} 是一款${materials.zh}台上盆。选择所需款式，还可选配不同颜色的弹跳下水器和存水弯。`,
  };
}

export function buildBasinCatalog(parts) {
  const groups = new Map();
  for (const part of parts.filter(p => p.type === "Waskom")) {
    const code = part.code.match(/^WK-([A-Z]{2})/i)?.[1];
    if (!code || !MODELS[code]) throw new Error(`Unknown BRAUER basin model: ${part.code}`);
    if (!part.sku || !part.image) throw new Error(`Incomplete BRAUER basin: ${part.code}`);
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code).push(part);
  }
  const products = [], options = [];
  for (const [code, parts] of groups) {
    const [model, material] = MODELS[code];
    // Stable negative IDs belong to derived website products, never CRM IDs.
    const id = -200000 - code.charCodeAt(0) * 100 - code.charCodeAt(1);
    const combinations = parts.map(p => ({
      sku: p.sku,
      options: Object.fromEntries(Object.entries({
        kleur: p.kleur, maat: p.breedte, vorm: p.vorm,
        ...(code === "ML" ? { uitvoering: p.code === "WK-ML42ROHAN" ? "Hamerslag" : "Standaard" } : {}),
      }).filter(([, value]) => value)),
      image: p.image, images: p.images, drawing: p.drawing,
    }));
    const axes = Object.entries({ kleur: "Kleur", maat: "Maat", vorm: "Vorm", uitvoering: "Uitvoering" })
      .filter(([key]) => combinations.every(c => c.options[key]))
      .map(([key, label]) => ({ key, label, values: [...new Set(combinations.map(c => c.options[key]))].map(value => ({
        value, label: value,
        ...(key === "kleur" ? { image: combinations.find(c => c.options[key] === value).image } : {}),
      })) }));
    const keys = combinations.map(c => JSON.stringify(axes.map(a => c.options[a.key])));
    if (new Set(keys).size !== keys.length) throw new Error(`Ambiguous BRAUER basin choices: ${model}`);
    const translations = description(model, material);
    products.push({
      id, name: `Waskom ${model}`, slug: `brauer-waskom-${model.toLowerCase()}`,
      sku: parts.length === 1 ? parts[0].sku : null,
      description: translations.nl, description_i18n: translations,
      short_description: null, thumbnail_path: null, featured: false,
      stock_unit: "Pcs", brand: "brauer", series: model,
      product_type: "Waskommen", collection: "bathroom", image_url: parts[0].image,
    });
    options.push({ product_id: id, axes, combinations });
  }
  return { products, options };
}
