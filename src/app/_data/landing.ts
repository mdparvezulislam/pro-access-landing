import { cache } from "react";
import mongoose from "mongoose";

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
import { defaultData } from "@/seed/defaultData";

let seedAttempt: Promise<void> | null = null;

async function ensureSeeded(): Promise<void> {
  if (seedAttempt) return seedAttempt;

  seedAttempt = (async () => {
    try {
      if (mongoose.connection.readyState !== 1) return;
      const settingsCount = await Settings.countDocuments();
      if (settingsCount > 0) return;
      await seedDatabase();
    } catch (error) {
      console.warn(
        "[landing] seed skipped:",
        error instanceof Error ? error.message : error,
      );
    }
  })();

  return seedAttempt;
}

export type Plain<T> = T & { _id: string };

export interface LandingData {
  settings: Record<string, unknown> | null;
  products: Record<string, unknown>[];
  reviews: Record<string, unknown>[];
  faqs: Record<string, unknown>[];
  flashOffers: Record<string, unknown>[];
  vipPlan: Record<string, unknown> | null;
  vipStats: { activeMembers: number; totalPayments: number } | null;
  now: number;
}

function serialize<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString() as unknown as T;
  if (Array.isArray(value)) return value.map(serialize) as unknown as T;

  if (typeof value === "object") {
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

/** Settings only — used by the root layout (header/footer chrome). */
export const getSettings = cache(async () => {
  try {
    const conn = await connectDB();
    if (!conn || mongoose.connection.readyState !== 1) return defaultData as unknown as Record<string, unknown>;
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
    if (!conn || mongoose.connection.readyState !== 1) {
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
