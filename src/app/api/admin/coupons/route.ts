export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AffiliateCoupon from '@/models/AffiliateCoupon';
import { verifyAdmin } from '@/lib/adminAuth';

// GET: List all coupons for admin panel
export async function GET() {
  try {
    const { valid } = await verifyAdmin();
    if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const coupons = await AffiliateCoupon.find()
      .populate('affiliateId', 'fullName email telegramUsername')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(coupons);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch coupons' }, { status: 500 });
  }
}

// POST: Create a new admin or affiliate coupon
export async function POST(req: Request) {
  try {
    const { valid } = await verifyAdmin();
    if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const body = await req.json().catch(() => null);

    if (!body || !body.couponCode) {
      return NextResponse.json({ error: 'Coupon code is required' }, { status: 400 });
    }

    const cleanCode = body.couponCode.trim().toUpperCase();

    const existing = await AffiliateCoupon.findOne({ couponCode: cleanCode });
    if (existing) {
      return NextResponse.json({ error: 'Coupon code already exists' }, { status: 400 });
    }

    const couponData: any = {
      couponCode: cleanCode,
      discountPercent: Number(body.discountPercent) || 10,
      commissionPercent: Number(body.commissionPercent) || 0,
      usageLimit: Number(body.usageLimit) || 0,
      totalUsed: 0,
      active: body.active !== false,
      expireDate: body.expireDate ? new Date(body.expireDate) : null,
      affiliateId: body.affiliateId ? body.affiliateId : null,
    };

    const newCoupon = await AffiliateCoupon.create(couponData);
    return NextResponse.json(newCoupon, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create coupon' }, { status: 500 });
  }
}
