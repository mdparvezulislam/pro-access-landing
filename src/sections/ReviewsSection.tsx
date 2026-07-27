"use client";

import { Star } from "lucide-react";
import Image from "next/image";
import React, { useState } from "react";

import { Reveal } from "@/components/ui/Reveal";
import { Section, SectionHeader } from "@/components/ui/Section";
import { useLanguage } from "@/hooks/useLanguage";

/**
 * Reviews.
 *
 * Removed: a `CheckCircle2` "verified" tick rendered next to every single
 * reviewer. There is no verification field on the Review model — that badge was
 * asserting something the data does not know, which is precisely the kind of
 * signal that reduces trust when a buyer is about to send money with no escrow.
 *
 * Added: the real `createdAt` date, avatars through next/image, natural card
 * heights via CSS columns, and expand-in-place for long text so a detailed
 * review is not truncated into uselessness.
 */

const TRUNCATE_AT = 240;

interface ReviewItem {
  _id?: string;
  visible?: boolean;
  order?: number;
  rating?: number;
  reviewEn?: string;
  reviewBn?: string;
  image?: string;
  name?: string;
  roleEn?: string;
  roleBn?: string;
  createdAt?: string;
}

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`size-3.5 ${
            i < rating ? "fill-accent text-accent" : "text-ink-500"
          }`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review, index }: { review: ReviewItem; index: number }) {
  const { t, lang } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  const body = t(review.reviewEn, review.reviewBn);
  const isLong = body.length > TRUNCATE_AT;
  const shown = expanded || !isLong ? body : `${body.slice(0, TRUNCATE_AT).trimEnd()}…`;
  const rating = Math.max(0, Math.min(5, review.rating ?? 5));
  const name = review.name ?? "";

  const date = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString(
        lang === "bn" ? "bn-BD" : "en-GB",
        { year: "numeric", month: "short" },
      )
    : null;

  return (
    <Reveal
      as="article"
      delay={Math.min(index, 3) * 60}
      className="surface mb-5 block break-inside-avoid p-5"
    >
      <Stars
        rating={rating}
        label={t(`${rating} out of 5`, `৫-এর মধ্যে ${rating}`)}
      />

      <p className="mt-3 text-sm text-ink-200">{shown}</p>

      {isLong ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="tap mt-2 text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
        >
          {expanded ? t("Show less", "কম দেখুন") : t("Read more", "আরও পড়ুন")}
        </button>
      ) : null}

      <footer className="mt-5 flex items-center gap-3 border-t border-(--hairline) pt-4">
        {review.image ? (
          <Image
            src={review.image}
            alt=""
            width={36}
            height={36}
            sizes="36px"
            className="size-9 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-ink-700 text-xs font-bold text-ink-200"
          >
            {name.trim().charAt(0).toUpperCase() || "?"}
          </span>
        )}

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink-50">{name}</p>
          <p className="truncate text-xs text-ink-400">
            {[t(review.roleEn, review.roleBn), date].filter(Boolean).join(" · ")}
          </p>
        </div>
      </footer>
    </Reveal>
  );
}

export const ReviewsSection = ({ data }: { data?: unknown[] }) => {
  const { t, lang } = useLanguage();

  const reviews = ((data ?? []) as ReviewItem[])
    .filter((r) => r?.visible !== false && (r?.reviewEn || r?.reviewBn))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (reviews.length === 0) return null;

  return (
    <Section id="reviews" titleId="reviews-title" lang={lang}>
      <SectionHeader
        titleId="reviews-title"
        lang={lang}
        eyebrow={t("Reviews", "রিভিউ")}
        title={t("What members say", "মেম্বাররা যা বলছেন")}
        description={t(
          `${reviews.length} published ${reviews.length === 1 ? "review" : "reviews"} from people who bought access.`,
          `যারা অ্যাক্সেস কিনেছেন তাদের ${reviews.length}টি প্রকাশিত রিভিউ।`,
        )}
      />

      {/* CSS columns give genuinely varied heights with no JS and no gaps. */}
      <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {reviews.map((review, i) => (
          <ReviewCard key={String(review._id ?? i)} review={review} index={i} />
        ))}
      </div>
    </Section>
  );
};

export default ReviewsSection;
