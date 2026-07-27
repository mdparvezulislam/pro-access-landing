export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AffiliateCoupon from '@/models/AffiliateCoupon';
import AffiliateUser from '@/models/AffiliateUser';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawCode = searchParams.get('code');

    if (!rawCode || !rawCode.trim()) {
      return NextResponse.json({ valid: false, error: 'Coupon code is required' }, { status: 400 });
    }

    const code = rawCode.trim().toUpperCase();

    await connectDB();

    const coupon = await AffiliateCoupon.findOne({
      couponCode: { $regex: new RegExp(`^${code}$`, 'i') },
    });

    if (!coupon) {
      return NextResponse.json({ valid: false, error: 'Invalid coupon code' }, { status: 404 });
    }

    if (!coupon.active) {
      return NextResponse.json({ valid: false, error: 'This coupon is currently disabled' }, { status: 400 });
    }

    if (coupon.expireDate && new Date() > new Date(coupon.expireDate)) {
      return NextResponse.json({ valid: false, error: 'This coupon code has expired' }, { status: 410 });
    }

    if (coupon.usageLimit > 0 && coupon.totalUsed >= coupon.usageLimit) {
      return NextResponse.json({ valid: false, error: 'Coupon usage limit has been reached' }, { status: 410 });
    }

    let affiliateName = 'Pro Access VIP Promo';
    if (coupon.affiliateId) {
      const affiliate = await AffiliateUser.findById(coupon.affiliateId).select('fullName status banned');
      if (affiliate && !affiliate.banned && affiliate.status === 'active') {
        affiliateName = affiliate.fullName;
      }
    }

    return NextResponse.json({
      valid: true,
      coupon: {
        id: coupon._id.toString(),
        code: coupon.couponCode,
        discountPercent: coupon.discountPercent,
        commissionPercent: coupon.commissionPercent,
        usageLimit: coupon.usageLimit,
        totalUsed: coupon.totalUsed,
        affiliateName,
        affiliateId: coupon.affiliateId ? coupon.affiliateId.toString() : null,
      },
    });
  } catch {
    return NextResponse.json({ valid: false, error: 'Failed to validate coupon' }, { status: 500 });
  }
}
