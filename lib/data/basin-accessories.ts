import type { ProductCombination } from "./product-options.generated";

export type BasinAccessory = {
  slug: string;
  name: string;
  kind: "waste" | "siphon";
  combinations: ProductCombination[];
};
