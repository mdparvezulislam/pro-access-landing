import { cache } from "react";

import connectDB from "@/lib/mongodb";
import FAQ from "@/models/FAQ";
import FlashOffer from "@/models/FlashOffer";
import Product from "@/models/Product";
import Review from "@/models/Review";
import Settings from "@/models/Settings";
import VIPMembershipPayment from "@/models/VIPMembershipPayment";
import VIPMembershipUser from "@/models/VIPMembershipUser";
import VIPPlan from "@/models/VIPPlan";
import { seedDatabase } from "@/lib/seedDatabase";

/**
 * Server-side data access for the public marketing surface.
 *
 * Three things this fixes versus the previous inline fetching:
 *
 *  1. Seeding no longer runs per request. It is single-flight per process and
 *     its errors are contained — previously `layout.tsx` and `page.tsx` each
 *     ran `countDocuments()` on every render, and concurrent prerender workers
 *     raced each other into duplicate-key failures that aborted the build.
 *  2. Flash-offer expiry is one `updateMany` instead of an unbounded
 *     `await offer.save()` loop executed during a GET render.
 *  3. VIP plan + stats are read here rather than client-fetched, so the
 *     highest-value block is server-rendered instead of popping in.
 *
 * `cache()` dedupes within a single render pass (layout + page share one hit);
 * `export const revalidate` on the route handles cross-request caching. CMS
 * writes already call `revalidatePath('/')`, so ISR invalidates correctly.
 */

// ---------------------------------------------------------------------------
// Seeding — single-flight, non-fatal
// ---------------------------------------------------------------------------

let seedAttempt: Promise<void> | null = null;

async function ensureSeeded(): Promise<void> {
  if (seedAttempt) return seedAttempt;

  seedAttempt = (async () => {
    try {
      const settingsCount = await Settings.countDocuments();
      if (settingsCount > 0) return;
      await seedDatabase();
    } catch (error) {
      // A parallel worker almost certainly won the race. The page renders from
      // whatever is in the database; empty states cover the rest. Never fail a
      // render — and never fail a build — because of an optional bootstrap.
      console.warn(
        "[landing] seed skipped:",
        error instanceof Error ? error.message : error,
      );
    }
  })();

  return seedAttempt;
}

// ---------------------------------------------------------------------------
// Types — structural only; these mirror the CMS models, they do not alter them
// ---------------------------------------------------------------------------

export type Plain<T> = T & { _id: string };

export interface LandingData {
  settings: Record<string, unknown> | null;
  products: Record<string, unknown>[];
  reviews: Record<string, unknown>[];
  faqs: Record<string, unknown>[];
  flashOffers: Record<string, unknown>[];
  vipPlan: Record<string, unknown> | null;
  vipStats: { activeMembers: number; totalPayments: number } | null;
  /** Server clock at render time. Countdowns diff against this instead of
   *  calling Date.now() during render, which would desync server and client. */
  now: number;
}

/**
 * `.lean()` already returns plain objects, but ObjectId and Date instances
 * survive it and cannot cross the server/client boundary. Convert only those
 * two, rather than paying for a full JSON.parse(JSON.stringify(...)) round
 * trip over the entire CMS payload on every render.
 */
function serialize<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString() as unknown as T;
  if (Array.isArray(value)) return value.map(serialize) as unknown as T;

  if (typeof value === "object") {
    // ObjectId and Buffer both expose toHexString / toString round-trips.
    const maybeOid = value as { _bsontype?: string; toString(): string };
    if (maybeOid._bsontype === "ObjectId") {
      return maybeOid.toString() as unknown as T;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = serialize(v);
    }
    return out as T;
  }

  return value;
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

import { defaultData } from "@/seed/defaultData";

/** Settings only — used by the root layout (header/footer chrome). */
export const getSettings = cache(async () => {
  try {
    const conn = await connectDB();
    if (!conn) return defaultData;
    await ensureSeeded();
    const settings = await Settings.findOne().lean();
    return settings ? serialize(settings) : (defaultData as unknown as Record<string, unknown>);
  } catch {
    return defaultData as unknown as Record<string, unknown>;
  }
});

/** Everything the homepage renders, in one pass. */
export const getLandingData = cache(async (): Promise<LandingData> => {
  const now = Date.now();
  try {
    const conn = await connectDB();
    if (!conn) {
      return {
        settings: defaultData as unknown as Record<string, unknown>,
        products: defaultData.products as unknown as Record<string, unknown>[],
        reviews: defaultData.reviews as unknown as Record<string, unknown>[],
        faqs: defaultData.faqs as unknown as Record<string, unknown>[],
        flashOffers: [],
        vipPlan: null,
        vipStats: null,
        now,
      };
    }
    await ensureSeeded();

    const nowDate = new Date(now);

    try {
      await FlashOffer.updateMany(
        { expired: false, endDate: { $lt: nowDate } },
        { $set: { expired: true } },
      );
    } catch (error) {
      console.warn(
        "[landing] flash-offer expiry sweep failed:",
        error instanceof Error ? error.message : error,
      );
    }

    const [
      settings,
      products,
      reviews,
      faqs,
      flashOffers,
      vipPlan,
      activeMembers,
      totalPayments,
    ] = await Promise.all([
      Settings.findOne().lean(),
      Product.find({ visible: true }).sort({ order: 1 }).lean(),
      Review.find({ visible: true }).sort({ order: 1 }).lean(),
      FAQ.find({ visible: true }).sort({ order: 1 }).lean(),
      FlashOffer.find({
        visible: true,
        expired: false,
        startDate: { $lte: nowDate },
        endDate: { $gte: nowDate },
      })
        .sort({ order: 1 })
        .lean(),
      VIPPlan.findOne({ featured: true, visible: true }).lean(),
      VIPMembershipUser.countDocuments({ status: "active" }),
      VIPMembershipPayment.countDocuments({ verified: true }),
    ]);

    const finalProducts = (products && products.length > 0) ? products : defaultData.products;

    return {
      settings: settings ? serialize(settings) : (defaultData as unknown as Record<string, unknown>),
      products: serialize(finalProducts) ?? [],
      reviews: reviews && reviews.length > 0 ? serialize(reviews) : (defaultData.reviews as unknown as Record<string, unknown>[]),
      faqs: faqs && faqs.length > 0 ? serialize(faqs) : (defaultData.faqs as unknown as Record<string, unknown>[]),
      flashOffers: serialize(flashOffers) ?? [],
      vipPlan: vipPlan ? serialize(vipPlan) : (defaultData.vipPlan as unknown as Record<string, unknown>),
      vipStats:
        activeMembers > 0 || totalPayments > 0
          ? { activeMembers, totalPayments }
          : null,
      now,
    };
  } catch (error) {
    console.warn("[landing] DB fetch failed, using defaultData fallback:", error);
    return {
      settings: defaultData as unknown as Record<string, unknown>,
      products: defaultData.products as unknown as Record<string, unknown>[],
      reviews: defaultData.reviews as unknown as Record<string, unknown>[],
      faqs: defaultData.faqs as unknown as Record<string, unknown>[],
      flashOffers: [],
      vipPlan: defaultData.vipPlan as unknown as Record<string, unknown>,
      vipStats: null,
      now,
    };
  }
});
