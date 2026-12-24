import Image from "next/image";

import type { Brand } from "@/lib/data/brands";
import { cn } from "@/lib/utils";

/**
 * De merknaam boven een product: het logobestand als we dat hebben, anders de
 * naam als woordmerk in onze eigen letter.
 *
 * Die terugval is er zodat een merk erbij kan zonder dat er eerst een logo
 * aangeleverd is — VEOLUNO en FLEX-SURFACES staan nu zo op de kaarten. Komt het
 * logo later binnen, dan is het één regel in `lib/data/brands.ts`.
 */
const MATEN = {
  kaart: { beeld: "h-3 max-w-[5.5rem] opacity-70", tekst: "text-[0.66rem] tracking-[0.22em] text-ink-soft/75" },
  detail: { beeld: "h-5 max-w-[9rem]", tekst: "text-[0.7rem] tracking-[0.32em] text-ink-soft" },
  pagina: { beeld: "h-9 max-w-[14rem]", tekst: "text-sm tracking-[0.3em] text-ink" },
} as const;

export function BrandMark({
  brand,
  size = "kaart",
  className,
  priority = false,
}: {
  brand: Brand;
  size?: keyof typeof MATEN;
  className?: string;
  priority?: boolean;
}) {
  const maat = MATEN[size];
  if (brand.logo) {
    return (
      <Image
        src={brand.logo}
        alt={brand.name}
        width={brand.logoWidth ?? 600}
        height={brand.logoHeight ?? 102}
        className={cn("w-auto object-contain", maat.beeld, className)}
        priority={priority}
      />
    );
  }
  return <span className={cn("block font-medium uppercase", maat.tekst, className)}>{brand.name}</span>;
}
