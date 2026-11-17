"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ImageOff } from "lucide-react";
import type { ProductVariant } from "@/lib/data/catalog";
import { cn } from "@/lib/utils";
import { useLocale } from "next-intl";
import { term } from "@/lib/data/catalog-i18n";

export function ProductGallery({
  variants,
  fallbackImage,
  productName,
  noImageLabel,
  colourLabel,
  activeIndex,
  onVariantChange,
}: {
  variants: ProductVariant[];
  fallbackImage: string | null;
  productName: string;
  noImageLabel: string;
  colourLabel: string;
  /** Optioneel: aangestuurd door een parent (bv. ProductHero) zodat de SKU-balk meeklikt. */
  activeIndex?: number;
  onVariantChange?: (i: number) => void;
}) {
  // variants with at least one image
  const withImages = useMemo(() => variants.filter((v) => v.images.length > 0), [variants]);
  const swatches = useMemo(() => withImages.filter((v) => v.colorHex || v.name), [withImages]);
  const showSwatches = swatches.length > 1;

  const locale = useLocale();
  const [internalIdx, setInternalIdx] = useState(0);
  const variantIdx = activeIndex ?? internalIdx;
  const setVariantIdx = (i: number) => {
    if (onVariantChange) onVariantChange(i);
    else setInternalIdx(i);
  };
  const [imgIdx, setImgIdx] = useState(0);

  const activeVariant = withImages[variantIdx];
  const images = activeVariant?.images?.length
    ? activeVariant.images
    : fallbackImage
      ? [fallbackImage]
      : [];
  const main = images[Math.min(imgIdx, images.length - 1)] ?? fallbackImage;

  function pickVariant(i: number) {
    setVariantIdx(i);
    setImgIdx(0);
  }

  return (
    <div className="w-full">
      <div className="relative w-full aspect-[4/3] overflow-hidden rounded-[1.4rem] border border-cream/15 bg-sand-100 sm:aspect-square sm:rounded-[1.8rem]">
        {main ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={main}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="absolute inset-0"
            >
              <Image src={main} alt={productName} fill priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-clay-700/45">
            <ImageOff className="h-10 w-10" />
            <span>{noImageLabel}</span>
          </div>
        )}
      </div>

      {/* thumbnails for the active variant */}
      {images.length > 1 && (
        <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <button
              key={src}
              onClick={() => setImgIdx(i)}
              className={cn(
                "relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-colors",
                i === Math.min(imgIdx, images.length - 1) ? "border-terracotta-400" : "border-cream/15 hover:border-cream/40",
              )}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* colour swatches */}
      {showSwatches && (
        <div className="mt-5">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-cream/50">
            {colourLabel} · {activeVariant?.name ? term(activeVariant.name, locale) : `${variantIdx + 1}`}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {withImages.map((v, i) => {
              const isActive = i === variantIdx;
              return (
                <button
                  key={v.id}
                  onClick={() => pickVariant(i)}
                  title={v.name ? term(v.name, locale) : undefined}
                  aria-label={v.name ? term(v.name, locale) : `Colour ${i + 1}`}
                  className={cn(
                    "relative h-9 w-9 overflow-hidden rounded-full border transition-transform",
                    isActive ? "scale-110 border-cream ring-2 ring-terracotta-400 ring-offset-2 ring-offset-sea-900" : "border-cream/30 hover:scale-105",
                  )}
                  style={v.colorHex ? { backgroundColor: v.colorHex } : undefined}
                >
                  {!v.colorHex && v.images[0] && (
                    <Image src={v.images[0]} alt="" fill sizes="36px" className="object-cover" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
