'use client';

import React, { useState, useEffect } from 'react';
import {
  Ticket,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Edit2,
  RefreshCw,
  Sparkles,
  Percent,
  Tag,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface CouponItem {
  _id: string;
  couponCode: string;
  discountPercent: number;
  commissionPercent: number;
  usageLimit: number;
  totalUsed: number;
  active: boolean;
  expireDate?: string | null;
  affiliateId?: {
    _id: string;
    fullName: string;
    email: string;
  } | null;
  createdAt?: string;
}

export function CouponsTab() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);

  const [formData, setFormData] = useState({
    couponCode: '',
    discountPercent: 10,
    commissionPercent: 20,
    usageLimit: 0,
    expireDate: '',
    active: true,
  });

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/coupons');
      if (res.ok) {
        const data = await res.json();
        setCoupons(data);
      } else {
        toast.error('Failed to load coupons');
      }
    } catch {
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleGenerateCode = () => {
    const prefixes = ['PROMO', 'VIP', 'OFFER', 'SPECIAL', 'SAVE'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(Math.random() * 9000) + 1000;
    setFormData((prev) => ({ ...prev, couponCode: `${prefix}${num}` }));
  };

  const handleOpenCreate = () => {
    setEditingCoupon(null);
    setFormData({
      couponCode: '',
      discountPercent: 10,
      commissionPercent: 0,
      usageLimit: 50,
      expireDate: '',
      active: true,
    });
    handleGenerateCode();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (coupon: CouponItem) => {
    setEditingCoupon(coupon);
    setFormData({
      couponCode: coupon.couponCode,
      discountPercent: coupon.discountPercent,
      commissionPercent: coupon.commissionPercent || 0,
      usageLimit: coupon.usageLimit || 0,
      expireDate: coupon.expireDate ? new Date(coupon.expireDate).toISOString().split('T')[0] : '',
      active: coupon.active !== false,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.couponCode.trim()) {
      toast.error('Coupon code is required');
      return;
    }

    try {
      const url = editingCoupon ? `/api/admin/coupons/${editingCoupon._id}` : '/api/admin/coupons';
      const method = editingCoupon ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success(editingCoupon ? 'Coupon updated successfully!' : 'Coupon created successfully!');
        setIsModalOpen(false);
        fetchCoupons();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Operation failed');
      }
    } catch {
      toast.error('An error occurred');
    }
  };

  const handleToggleActive = async (coupon: CouponItem) => {
    try {
      const res = await fetch(`/api/admin/coupons/${coupon._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !coupon.active }),
      });
      if (res.ok) {
        toast.success(`Coupon ${!coupon.active ? 'activated' : 'disabled'}`);
        fetchCoupons();
      } else {
        toast.error('Failed to toggle coupon status');
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this coupon?')) return;
    try {
      const res = await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Coupon deleted');
        fetchCoupons();
      } else {
        toast.error('Failed to delete coupon');
      }
    } catch {
      toast.error('Failed to delete coupon');
    }
  };

  const filteredCoupons = coupons.filter((c) =>
    c.couponCode.toLowerCase().includes(search.toLowerCase()) ||
    (c.affiliateId?.fullName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Ticket className="size-5 text-amber-500" />
            <span>Coupon Code Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Create, track, and manage promotional discount coupons with limit controls.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchCoupons}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Refresh Coupons"
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg shadow-amber-500/20"
          >
            <Plus className="size-4" />
            <span>Create New Coupon</span>
          </button>
        </div>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search coupon code..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-slate-400">
          <span>Total: <strong className="text-white">{coupons.length}</strong></span>
          <span>Active: <strong className="text-emerald-400">{coupons.filter(c => c.active).length}</strong></span>
          <span>Disabled: <strong className="text-slate-400">{coupons.filter(c => !c.active).length}</strong></span>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] font-bold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Coupon Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Usage Progress</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3">Owner / Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    <RefreshCw className="size-6 animate-spin mx-auto mb-2 text-amber-500" />
                    Loading coupons...
                  </td>
                </tr>
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No coupons found. Click "Create New Coupon" to add one.
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((coupon) => {
                  const isExpired = coupon.expireDate && new Date() > new Date(coupon.expireDate);
                  const isLimitReached = coupon.usageLimit > 0 && coupon.totalUsed >= coupon.usageLimit;

                  return (
                    <tr key={coupon._id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-sm text-white px-2.5 py-1 rounded bg-slate-950 border border-slate-800 inline-block">
                          {coupon.couponCode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-amber-400 text-sm">
                        {coupon.discountPercent}% OFF
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-200">
                            {coupon.totalUsed} {coupon.usageLimit > 0 ? `/ ${coupon.usageLimit}` : 'uses (Unlimited)'}
                          </span>
                        </div>
                        {coupon.usageLimit > 0 && (
                          <div className="w-24 h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${isLimitReached ? 'bg-rose-500' : 'bg-amber-500'}`}
                              style={{ width: `${Math.min(100, (coupon.totalUsed / coupon.usageLimit) * 100)}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {coupon.expireDate ? (
                          <span className={`flex items-center gap-1 ${isExpired ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>
                            <Clock className="size-3.5" />
                            {new Date(coupon.expireDate).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-slate-500">No Expiration</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {coupon.affiliateId ? (
                          <span className="text-slate-300 font-medium">{coupon.affiliateId.fullName}</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px] font-bold uppercase border border-amber-500/20">
                            Store Promo
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {!coupon.active ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 text-2xs font-bold uppercase">
                            <XCircle className="size-3" /> Disabled
                          </span>
                        ) : isExpired ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 text-2xs font-bold uppercase border border-rose-500/20">
                            <Clock className="size-3" /> Expired
                          </span>
                        ) : isLimitReached ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-2xs font-bold uppercase border border-amber-500/20">
                            <AlertCircle className="size-3" /> Limit Reached
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-2xs font-bold uppercase border border-emerald-500/20">
                            <CheckCircle2 className="size-3" /> Active
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-1">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(coupon)}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            coupon.active
                              ? 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950'
                          }`}
                          title={coupon.active ? 'Disable Coupon' : 'Enable Coupon'}
                        >
                          {coupon.active ? <XCircle className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(coupon)}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-400 hover:text-white transition-colors"
                          title="Edit Coupon"
                        >
                          <Edit2 className="size-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(coupon._id)}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950 text-rose-400 hover:bg-rose-500 hover:text-white transition-colors"
                          title="Delete Coupon"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create / Edit Coupon */}
      {isModalOpen && (
        <div className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Tag className="size-4 text-amber-500" />
                <span>{editingCoupon ? 'Edit Coupon' : 'Create New Coupon'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Code + Random Gen */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Coupon Code *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={formData.couponCode}
                    onChange={(e) => setFormData({ ...formData, couponCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. VIP2026"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold uppercase text-white focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateCode}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-400 flex items-center gap-1"
                  >
                    <Sparkles className="size-3.5" />
                    <span>Generate</span>
                  </button>
                </div>
              </div>

              {/* Discount % */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Discount (%) *</label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={formData.discountPercent}
                      onChange={(e) => setFormData({ ...formData, discountPercent: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                    />
                    <Percent className="absolute right-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-500" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Usage Limit (0=∞)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.usageLimit}
                    onChange={(e) => setFormData({ ...formData, usageLimit: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Expiration Date */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Expiration Date (Optional)</label>
                <input
                  type="date"
                  value={formData.expireDate}
                  onChange={(e) => setFormData({ ...formData, expireDate: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Status Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-xs font-semibold text-slate-300">Active Status</span>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, active: !formData.active })}
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase transition-colors ${
                    formData.active ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {formData.active ? 'Active' : 'Disabled'}
                </button>
              </div>

              {/* Action buttons */}
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20"
                >
                  {editingCoupon ? 'Save Changes' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CouponsTab;
