import { describe, expect, it } from "vitest";
import { catalogProducts } from "../data/products.generated";
import { productCombinations } from "../data/product-options.generated";
import { meubelOnderdelen } from "../data/brauer-meubels.generated";

const basins = catalogProducts.filter(p => p.brand === "brauer" && p.productType === "Waskommen");

describe("standalone BRAUER basins", () => {
  it("publishes exactly the existing basin SKUs, with their own images", () => {
    const source = meubelOnderdelen.filter(p => p.type === "Waskom");
    const published = basins.flatMap(p => productCombinations[p.id]);
    expect(basins).toHaveLength(13);
    expect(published.map(p => p.sku).sort()).toEqual(source.map(p => p.sku).sort());
    for (const combination of published) {
      expect(combination.image).toBe(source.find(p => p.sku === combination.sku)?.image);
    }
  });

  it("keeps every SKU individually selectable, including both Molten finishes", () => {
    for (const product of basins) {
      const choices = productCombinations[product.id].map(c =>
        JSON.stringify(product.optionAxes!.map(axis => c.options[axis.key])),
      );
      expect(new Set(choices).size, product.name).toBe(choices.length);
      for (const combination of productCombinations[product.id]) {
        for (const axis of product.optionAxes!) {
          expect(axis.values.some(v => v.value === combination.options[axis.key])).toBe(true);
        }
      }
    }
    const molten = basins.find(p => p.name === "Waskom Molten")!;
    expect(productCombinations[molten.id].map(c => c.options.uitvoering).sort()).toEqual(["Hamerslag", "Standaard"]);
  });

  it("does not publish washbasins or other furniture components", () => {
    const otherSkus = new Set(meubelOnderdelen.filter(p => ["Wastafel", "Onderkast", "Topblad"].includes(p.type)).map(p => p.sku));
    expect(basins.flatMap(p => p.variantSkus ?? []).some(sku => otherSkus.has(sku))).toBe(false);
    expect(catalogProducts.some(p => p.brand === "brauer" && p.name.startsWith("Wastafel "))).toBe(false);
    expect(new Set(catalogProducts.map(p => p.id)).size).toBe(catalogProducts.length);
    for (const basin of basins) {
      expect(catalogProducts.filter(p => p.slug === basin.slug)).toHaveLength(1);
    }
  });

  it("provides distinct priced accessory SKUs for every colour", () => {
    for (const name of ["Klikwaste", "Design sifon", "Design sifon compact"]) {
      const product = catalogProducts.find(p => p.brand === "brauer" && p.name === name)!;
      const combinations = productCombinations[product.id];
      expect(combinations).toHaveLength(7);
      expect(new Set(combinations.map(c => c.options.kleur)).size).toBe(7);
      expect(combinations.every(c => c.sku.startsWith("BRA-5-"))).toBe(true);
    }
  });
});
