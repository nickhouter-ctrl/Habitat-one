"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, ShieldCheck, X } from "lucide-react";
import { useDialog } from "@/components/ui/use-dialog";
import { trackEvent } from "@/lib/analytics/track";
import { CRM_API, toCrmLocale } from "@/lib/account/crm";

/**
 * Laagste-prijsgarantie bij merkproducten (Brauer): label onder de prijs en een
 * klein formulier "Elders goedkoper gezien?". De melding komt als offerte-aanvraag
 * (bron `website:prijsgarantie`) in het CRM; Habitat One beoordeelt per geval.
 */
export function PriceMatch({ sku, name, brand }: { sku: string | null; name: string; brand: string }) {
  const t = useTranslations("priceMatch");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setSuccess(false);
    setError(null);
  }
  const dialog = useDialog(open, close);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const link = String(f.get("link") ?? "").trim();
    const prijs = String(f.get("price") ?? "").trim();
    const opmerking = String(f.get("message") ?? "").trim();
    const message = [
      "LAAGSTE-PRIJSGARANTIE",
      `Product: ${brand} ${name}${sku ? ` (${sku})` : ""}`,
      `Elders gezien: ${link}`,
      `Prijs daar (incl. btw + verzending, volgens klant): ${prijs}`,
      opmerking && `Opmerking: ${opmerking}`,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      const res = await fetch(`${CRM_API}/api/quote-requests`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(f.get("name") ?? ""),
          email: String(f.get("email") ?? ""),
          phone: String(f.get("phone") ?? "") || undefined,
          message,
          productSkus: [sku ?? ""],
          productNames: [`${brand} ${name}`],
          locale: toCrmLocale(locale),
          source: "website:prijsgarantie",
        }),
      });
      if (!res.ok) {
        setError(t("error"));
        return;
      }
      trackEvent("generate_lead", { form: "price_match", method: "form", items: 1 });
      setSuccess(true);
    } catch {
      setError(t("error"));
    } finally {
      setSubmitting(false);
    }
  }

  const veld =
    "mt-1 w-full rounded-sm border border-ink/20 bg-background px-3 py-2 text-sm text-ink outline-none focus:border-ink/60";

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
          <ShieldCheck className="h-4 w-4 text-sea-700" aria-hidden />
          {t("badge")}
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-ink-soft underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
        >
          {t("trigger")}
        </button>
      </div>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-clay-900/60 p-4 backdrop-blur-sm"
          onClick={close}
          ref={dialog}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="price-match-title"
        >
          <div
            className="relative max-h-[92vh] w-full max-w-lg overflow-auto rounded-sm border border-ink/15 bg-background p-5 shadow-[0_20px_80px_-30px_rgba(58,42,32,0.45)] sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={t("close")}
              onClick={close}
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-clay-700 transition-colors hover:bg-sand-200"
            >
              <X className="h-5 w-5" />
            </button>

            {success ? (
              <div className="py-6 text-center" role="status">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sea-500/15 text-sea-700">
                  <CheckCircle2 className="h-11 w-11" />
                </div>
                <h3 id="price-match-title" className="mt-4 font-display text-2xl text-ink">{t("successTitle")}</h3>
                <p className="mt-2 text-sm text-clay-700">{t("successText")}</p>
                <button onClick={close} className="btn btn-primary mt-6">{t("close")}</button>
              </div>
            ) : (
              <>
                <h3 id="price-match-title" className="pr-10 font-display text-2xl text-ink">{t("title")}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("intro", { brand })}</p>
                <ul className="mt-4 space-y-1.5 text-[0.82rem] leading-relaxed text-ink-soft">
                  {(["c1", "c2", "c3", "c4"] as const).map((k) => (
                    <li key={k} className="flex gap-2">
                      <span aria-hidden className="mt-[0.55em] inline-block size-1 shrink-0 rounded-full bg-ink/40" />
                      {t(k)}
                    </li>
                  ))}
                </ul>

                <form onSubmit={submit} className="mt-6 space-y-3">
                  <p className="text-sm text-ink">
                    {name}
                    {sku && <span className="ml-2 text-xs text-ink-soft">{sku}</span>}
                  </p>
                  <label className="block text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
                    {t("link")}
                    <input name="link" type="url" required placeholder="https://…" className={veld} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
                    {t("price")}
                    <input name="price" required inputMode="decimal" placeholder="€" className={veld} />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
                      {t("name")}
                      <input name="name" required autoComplete="name" className={veld} />
                    </label>
                    <label className="block text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
                      {t("phone")}
                      <input name="phone" type="tel" autoComplete="tel" className={veld} />
                    </label>
                  </div>
                  <label className="block text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
                    {t("email")}
                    <input name="email" type="email" required autoComplete="email" className={veld} />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
                    {t("message")}
                    <textarea name="message" rows={2} className={veld} />
                  </label>
                  {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
                  <button type="submit" disabled={submitting} className="btn btn-primary w-full justify-center">
                    {submitting ? t("submitting") : t("submit")}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>,
        // Naar <body>: de sticky productkolom is een eigen stapellaag, daarin valt de header eroverheen.
        document.body,
      )}
    </>
  );
}
