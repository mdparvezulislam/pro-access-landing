"use client";

import FlashOfferBanner from "@/components/FlashOfferBanner";
import FlashOfferFloating from "@/components/FlashOfferFloating";
import { FAQSection } from "@/sections/FAQSection";
import { Features } from "@/sections/Features";
import { FinalCTA } from "@/sections/FinalCTA";
import { Hero } from "@/sections/Hero";
import { ProductShowcase } from "@/sections/ProductShowcase";
import { ReviewsSection } from "@/sections/ReviewsSection";
import { TrustStrip } from "@/sections/TrustStrip";
import VIPSection from "@/sections/VIPSection";
import { LandingData } from "@/app/_data/landing";

type Dict = Record<string, unknown>;

const asDict = (v: unknown): Dict => (v && typeof v === "object" ? (v as Dict) : {});
const asArray = (v: unknown): Dict[] => (Array.isArray(v) ? (v as Dict[]) : []);

export default function HomePageClient({ data }: { data: LandingData }) {
  const settings = asDict(data.settings);
  const site = asDict(settings.site);
  const hero = asDict(settings.hero);
  const paymentSettings = asDict(settings.paymentSettings);

  const flashOffers = data.flashOffers;
  const inlineOffers = flashOffers.filter(
    (o) => o.showOnHomepage || o.selectedSection === "#homepage",
  );
  const stickyOffers = flashOffers.filter((o) => o.stickyEnabled);

  const heroImage =
    (data.vipPlan?.image as string | undefined) ||
    (data.products.find((p) => typeof p.image === "string" && p.image)
      ?.image as string | undefined) ||
    null;

  return (
    <>
      <Hero
        data={hero}
        image={heroImage}
        imageAlt={
          (data.vipPlan?.titleEn as string) ||
          (data.products[0]?.titleEn as string) ||
          "Product preview"
        }
      />

      <TrustStrip
        badges={asArray(settings.trustBadges)}
        paymentMethods={asArray(paymentSettings.methods)}
        stats={data.vipStats}
        telegramLink={site.telegramLink as string | undefined}
      />

      {inlineOffers.length > 0 && (
        <div className="shell flex flex-col gap-4 pb-(--section-y)">
          {inlineOffers.map((offer) => (
            <FlashOfferBanner
              key={String(offer._id)}
              /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
              offer={offer as any}
              now={data.now}
              variant={offer.featured ? "hero" : "default"}
            />
          ))}
        </div>
      )}

      <ProductShowcase data={data.products} />

      <VIPSection plan={data.vipPlan} stats={data.vipStats} />

      <Features
        data={asArray(settings.globalFeatures)}
        section={asDict(settings.featuresSection)}
      />

      <ReviewsSection data={data.reviews} />

      <FAQSection data={data.faqs} telegramLink={site.telegramLink as string | undefined} />

      <FinalCTA
        telegramLink={site.telegramLink as string | undefined}
        telegramHandle={site.telegramHandle as string | undefined}
      />

      {stickyOffers.length > 0 && (
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
        <FlashOfferFloating offers={stickyOffers as any} now={data.now} />
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Pro Access VIP Hub",
            url: process.env.NEXT_PUBLIC_APP_URL || "https://lifetimevipunlimited.com",
            logo: `${process.env.NEXT_PUBLIC_APP_URL || "https://lifetimevipunlimited.com"}/logo.png`,
            description:
              "Premium tools, methods and courses through one VIP membership in Bangladesh.",
            ...(site.telegramLink ? { sameAs: [site.telegramLink] } : {}),
          })
            .replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
