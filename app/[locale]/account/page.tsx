import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { fetchAccountMe } from "@/lib/account/server";
import { LOCALE_TAGS, formatEur } from "@/lib/account/intl";
import { LogoutButton } from "@/components/account/logout-button";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("metaMyAccount"), robots: { index: false, follow: false } };
}

type Commission = { referee: string; base: number; pct: number; amount: number; status: string; date: string };

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  const me = await fetchAccountMe();

  if (!me.loggedIn) {
    return (
      <section className="mx-auto max-w-md px-6 pb-24 pt-36 text-center">
        <h1 className="mb-2 text-2xl font-medium">{t("myAccount")}</h1>
        <p className="mb-6 text-sm text-ink-soft">{t("loginToView")}</p>
        <div className="flex justify-center gap-3">
          <Link href="/account/login" className="rounded-lg bg-ink px-5 py-2.5 text-sm font-medium text-white">{t("login")}</Link>
          <Link href="/account/aanvragen" className="rounded-lg border border-black/15 px-5 py-2.5 text-sm font-medium">{t("submitRequest")}</Link>
        </div>
      </section>
    );
  }

  const commissions = (me.commissions as Commission[]) ?? [];
  const fmt = (n: number) => formatEur(n, locale);
  const intl = LOCALE_TAGS[locale] ?? "en-GB";

  return (
    <section className="mx-auto max-w-2xl px-6 pb-24 pt-36">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium">{t("myAccount")}</h1>
        <LogoutButton />
      </div>

      {/* Doorklik naar het projectportaal (CRM) — server-route wisselt de sessie om. */}
      <a
        href={`/${locale}/account/projecten`}
        className="mt-6 flex items-center justify-between rounded-xl border border-black/10 bg-white p-4 transition-shadow hover:shadow-md"
      >
        <span>
          <span className="block font-medium">{t("myProjects")}</span>
          <span className="block text-sm text-ink-soft">{t("myProjectsNote")}</span>
        </span>
        <span aria-hidden className="text-lg">→</span>
      </a>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft">{t("email")}</p>
          <p className="mt-1 font-medium">{me.account.email}</p>
          {me.account.businessName && <p className="text-sm text-ink-soft">{me.account.businessName}</p>}
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft">{t("accountType")}</p>
          <p className="mt-1 font-medium">{me.account.tier === "aannemer" ? t("business") : t("private")}</p>
          <p className="text-sm text-ink-soft">{t("pricesVisibleNote")}</p>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-terracotta-600/20 bg-terracotta-600/5 p-5">
        <h2 className="font-medium">{t("resellerTitle")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("resellerBody")}</p>
        <Link href="/contact" className="mt-3 inline-flex text-sm font-medium text-terracotta-600 underline underline-offset-4">{t("resellerCta")}</Link>
      </div>

      {me.referredCustomers.length > 0 && (
        <div className="mt-6 rounded-xl border border-black/10 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{t("referredTitle")}</h2>
            <span className="text-sm text-ink-soft">
              {t("yourCommission")} <span className="font-semibold text-ink">{fmt(me.commissionTotal)}</span>
            </span>
          </div>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-ink-soft">
              <tr>
                <th className="py-1 font-normal">{t("colClient")}</th>
                <th className="py-1 text-right font-normal">{t("colOrders")}</th>
                <th className="py-1 text-right font-normal">{t("colYourCommission")}</th>
              </tr>
            </thead>
            <tbody>
              {me.referredCustomers.map((c, i) => (
                <tr key={i} className="border-t border-black/5 align-top">
                  <td className="py-2">
                    <span className="font-medium text-ink">{c.name}</span>
                    <span className="block text-xs text-ink-soft">
                      {c.scope === "particulier" ? t("scopePrivate") : t("scopeBusiness")} · {c.pct}% ·{" "}
                      {t("since")} {new Date(c.since).toLocaleDateString(intl, { month: "short", year: "numeric" })}
                    </span>
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {c.orderCount > 0 ? (
                      <>
                        {fmt(c.ordersTotal)}
                        <span className="block text-xs text-ink-soft">{c.orderCount} {c.orderCount === 1 ? t("orderSingular") : t("orderPlural")}</span>
                      </>
                    ) : (
                      <span className="text-ink-soft">{t("noneYet")}</span>
                    )}
                  </td>
                  <td className="py-2 text-right font-medium tabular-nums">{fmt(c.commissionTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-soft">
            {t("referredNote")}
          </p>
        </div>
      )}

      {commissions.length > 0 && (
        <div className="mt-4 rounded-xl border border-black/10 bg-white p-4">
          <h2 className="font-medium">{t("ordersPerOrder")}</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-ink-soft">
              <tr>
                <th className="py-1 font-normal">{t("colClient")}</th>
                <th className="py-1 text-right font-normal">{t("colOrder")}</th>
                <th className="py-1 text-right font-normal">%</th>
                <th className="py-1 text-right font-normal">{t("colCommission")}</th>
              </tr>
            </thead>
            <tbody>
              {commissions.map((c, i) => (
                <tr key={i} className="border-t border-black/5">
                  <td className="py-1.5">{c.referee}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmt(c.base)}</td>
                  <td className="py-1.5 text-right tabular-nums text-ink-soft">{c.pct}%</td>
                  <td className="py-1.5 text-right font-medium tabular-nums">{fmt(c.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
