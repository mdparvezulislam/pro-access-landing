"use client";

import { Send } from "lucide-react";
import Link from "next/link";
import React from "react";

import { useLanguage } from "@/hooks/useLanguage";

/**
 * Footer.
 *
 * Removed: a hardcoded `support@proaccess.vip` address that exists in no CMS
 * field and no inbox we can verify, a "v3.1.0 / Stable" build badge aimed at
 * nobody, and a "Quick links" column pointing at `#pricing` — a section that
 * has never rendered. Support email now comes from NEXT_PUBLIC_SUPPORT_EMAIL
 * and is omitted when unset rather than inventing one.
 */

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

const SECTION_LINKS = [
  { href: "/#vip", en: "VIP membership", bn: "ভিআইপি মেম্বারশিপ" },
  { href: "/#products", en: "Products", bn: "প্রোডাক্ট" },
  { href: "/#reviews", en: "Reviews", bn: "রিভিউ" },
  { href: "/#faq", en: "FAQ", bn: "সাধারণ প্রশ্ন" },
] as const;

interface FooterLink {
  labelEn?: string;
  labelBn?: string;
  url?: string;
}

export const Footer = ({ data }: { data?: unknown }) => {
  const { t, lang } = useLanguage();

  const settings = (data ?? {}) as Record<string, any>;
  const site = (settings.site ?? {}) as Record<string, string>;
  const footer = (settings.footer ?? {}) as {
    links?: FooterLink[];
    copyrightEn?: string;
    copyrightBn?: string;
  };

  const legalLinks: FooterLink[] =
    footer.links && footer.links.length > 0
      ? footer.links
      : [
          { labelEn: "Privacy Policy", labelBn: "গোপনীয়তা নীতি", url: "/privacy" },
          { labelEn: "Terms & Conditions", labelBn: "শর্তাবলী", url: "/terms" },
          { labelEn: "Refund Policy", labelBn: "রিফান্ড নীতি", url: "/refund" },
        ];

  const siteName = t(site.siteNameEn, site.siteNameBn) || "Pro Access";
  const copyright =
    t(footer.copyrightEn, footer.copyrightBn) ||
    `© ${new Date().getFullYear()} ${siteName}`;

  return (
    <footer
      lang={lang}
      className="border-t border-(--hairline) py-12 sm:py-16"
    >
      <div className="shell">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <Link
              href="/"
              className="tap mb-3 inline-flex items-center gap-2.5 font-bold tracking-tight text-ink-50"
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-md bg-accent text-sm font-bold text-ink-950"
              >
                {siteName.charAt(0)}
              </span>
              {siteName}
            </Link>
            <p className="max-w-[38ch] text-sm text-ink-400">
              {t(
                "Premium tools, methods and courses for Bangladesh. Payment is manual and verified by an admin before access is activated.",
                "বাংলাদেশের জন্য প্রিমিয়াম টুলস, মেথড ও কোর্স। পেমেন্ট ম্যানুয়াল — অ্যাডমিন যাচাই করার পর অ্যাক্সেস চালু হয়।",
              )}
            </p>
          </div>

          <nav aria-labelledby="footer-explore">
            <h2
              id="footer-explore"
              className="mb-3 text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase"
            >
              {t("Explore", "দেখুন")}
            </h2>
            <ul className="flex flex-col gap-2">
              {SECTION_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-ink-200 transition-colors hover:text-accent"
                  >
                    {t(link.en, link.bn)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-legal">
            <h2
              id="footer-legal"
              className="mb-3 text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase"
            >
              {t("Legal", "আইনি")}
            </h2>
            <ul className="flex flex-col gap-2">
              {legalLinks.map((link, i) => (
                <li key={link.url ?? i}>
                  <Link
                    href={link.url ?? "#"}
                    className="text-sm text-ink-200 transition-colors hover:text-accent"
                  >
                    {t(link.labelEn, link.labelBn)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="mb-3 text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase">
              {t("Support", "সাপোর্ট")}
            </h2>
            <ul className="flex flex-col gap-2">
              {site.telegramLink ? (
                <li>
                  <a
                    href={site.telegramLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-ink-200 transition-colors hover:text-accent"
                  >
                    <Send aria-hidden="true" className="size-4" />
                    {site.telegramHandle || t("Telegram", "টেলিগ্রাম")}
                  </a>
                </li>
              ) : null}
              {SUPPORT_EMAIL ? (
                <li>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="text-sm text-ink-200 transition-colors hover:text-accent"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-(--hairline) pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-ink-500">{copyright}</p>
          <Link
            href="/admin"
            className="text-xs text-ink-500 transition-colors hover:text-ink-200"
          >
            {t("Admin", "অ্যাডমিন")}
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
