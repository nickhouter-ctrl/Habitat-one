"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/**
 * Project photo gallery: a compact grid of thumbnails in timeline order
 * (before → construction → result), each opening a full-screen viewer
 * with previous/next (buttons, arrow keys, swipe) and Escape to close.
 */
export function ProjectShowcase({ images, title }: { images: string[]; title: string }) {
  const t = useTranslations("projects");
  const tc = useTranslations("common");
  const tn = useTranslations("nav");
  const [open, setOpen] = useState<number | null>(null);
  const [touchX, setTouchX] = useState<number | null>(null);
  const total = images.length;

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (d: number) => setOpen((i) => (i === null ? i : (i + d + total) % total)),
    [total],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, step]);

  const num = (i: number) => `${String(i + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

  return (
    <section className="bg-paper py-16 md:py-24">
      <div className="container-x">
        <div className="flex items-center justify-between border-y border-ink/15 py-3">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-ink">{t("galleryTitle")}</p>
          <p className="text-[0.66rem] uppercase tracking-[0.22em] text-ink-soft">
            {title} · {total}
          </p>
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 md:mt-10 md:gap-3 lg:grid-cols-4">
          {images.map((src, i) => (
            <li key={`${src}-${i}`}>
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`${title} — ${num(i)}`}
                className="group relative block aspect-[4/3] w-full overflow-hidden bg-sand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Image
                  src={src}
                  alt={`${title} — ${num(i)}`}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink/55 px-2 py-0.5 text-[0.6rem] tabular-nums tracking-[0.12em] text-paper">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {open !== null && (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-ink/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={close}
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
            setTouchX(null);
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 text-paper sm:px-8">
            <span className="text-[0.7rem] uppercase tracking-[0.22em] tabular-nums text-paper/80">
              {title} · {num(open)}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label={tn("close")}
              className="grid size-11 place-items-center rounded-full border border-paper/30 bg-ink/40 transition-colors hover:bg-ink/70"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="relative flex-1 px-4 pb-6 sm:px-20" onClick={(e) => e.stopPropagation()}>
            <div className="relative h-full w-full">
              <Image
                key={images[open]}
                src={images[open]}
                alt={`${title} — ${num(open)}`}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            </div>
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={tc("previous")}
                  className="absolute left-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-paper/30 bg-ink/40 text-paper transition-colors hover:bg-ink/70 sm:left-6"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={tc("next")}
                  className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-paper/30 bg-ink/40 text-paper transition-colors hover:bg-ink/70 sm:right-6"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
