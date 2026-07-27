export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AffiliateCoupon from '@/models/AffiliateCoupon';
import { verifyAdmin } from '@/lib/adminAuth';

// PATCH: Update coupon fields (active status, usageLimit, discount, expireDate)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { valid } = await verifyAdmin();
    if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: 'Missing request body' }, { status: 400 });

    const updateFields: any = {};
    if (body.couponCode) updateFields.couponCode = body.couponCode.trim().toUpperCase();
    if (typeof body.discountPercent === 'number') updateFields.discountPercent = body.discountPercent;
    if (typeof body.commissionPercent === 'number') updateFields.commissionPercent = body.commissionPercent;
    if (typeof body.usageLimit === 'number') updateFields.usageLimit = body.usageLimit;
    if (typeof body.active === 'boolean') updateFields.active = body.active;
    if (body.expireDate !== undefined) updateFields.expireDate = body.expireDate ? new Date(body.expireDate) : null;
    if (body.affiliateId !== undefined) updateFields.affiliateId = body.affiliateId || null;

    const updatedCoupon = await AffiliateCoupon.findByIdAndUpdate(id, updateFields, { new: true });
    if (!updatedCoupon) {
      return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });
    }

    return NextResponse.json(updatedCoupon);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update coupon' }, { status: 500 });
  }
}

// DELETE: Remove coupon
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { valid } = await verifyAdmin();
    if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const deleted = await AffiliateCoupon.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete coupon' }, { status: 500 });
  }
}
