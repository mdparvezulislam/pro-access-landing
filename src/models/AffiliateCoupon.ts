import mongoose, { Schema, Document } from 'mongoose';

export interface IAffiliateCoupon extends Document {
  couponCode: string;
  affiliateId?: mongoose.Types.ObjectId | null;
  discountPercent: number;
  commissionPercent: number;
  usageLimit: number;
  totalUsed: number;
  active: boolean;
  expireDate: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

function generateCouponCode(prefix = 'PROMO'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9]/g, '').substring(0, 6).toUpperCase();
  const digit = Math.floor(Math.random() * 9000) + 1000;
  return `${cleanPrefix}${digit}`;
}

const AffiliateCouponSchema = new Schema<IAffiliateCoupon>({
  couponCode: { type: String, default: () => generateCouponCode('PROMO'), unique: true, index: true },
  affiliateId: { type: Schema.Types.ObjectId, ref: 'AffiliateUser', required: false, index: true, default: null },
  discountPercent: { type: Number, default: 10, min: 1, max: 100 },
  commissionPercent: { type: Number, default: 20, min: 0, max: 100 },
  usageLimit: { type: Number, default: 0 }, // 0 = unlimited
  totalUsed: { type: Number, default: 0 },
  active: { type: Boolean, default: true, index: true },
  expireDate: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.models.AffiliateCoupon || mongoose.model<IAffiliateCoupon>('AffiliateCoupon', AffiliateCouponSchema);
