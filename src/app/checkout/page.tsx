'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/store/useStore';
import { useSettings } from '@/hooks/useCMS';
import {
  CheckCircle2,
  Copy,
  Send,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  ShoppingBag,
  Wallet,
  Lock,
  CreditCard,
  Smartphone,
  ChevronRight,
  Info,
  Check
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';

import { useCurrencyStore } from '@/store/useCurrencyStore';

export default function CheckoutPage() {
  const { language, selectedOrderContext } = useStore();
  const { convertPrice, currentCurrency, toggleCurrency } = useCurrencyStore();
  const { data: siteData, isLoading: settingsLoading } = useSettings();
  const router = useRouter();

  const paymentSettings = siteData?.paymentSettings || {
    instructionTitleEn: "Payment Instructions",
    instructionTitleBn: "পেমেন্ট নির্দেশাবলী",
    instructionsEn: [],
    instructionsBn: [],
    warningTextEn: "",
    warningTextBn: "",
  };
  
  const enabledMethods = (paymentSettings.methods || []).filter((m: any) => m.enabled).sort((a: any, b: any) => a.order - b.order);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  
  useEffect(() => {
    if (enabledMethods.length > 0 && !selectedMethodId) {
      setSelectedMethodId(enabledMethods[0].id);
    }
  }, [enabledMethods, selectedMethodId]);

  const selectedMethod = enabledMethods.find((m: any) => m.id === selectedMethodId) || enabledMethods[0];

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    telegram: '',
    transactionId: '',
    screenshot: '',
    couponCode: '',
  });
  const [couponValid, setCouponValid] = useState<any>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [copied, setCopied] = useState(false);

  const t = (en: string, bn: string) => language === 'en' ? (en || '') : (bn || '');

  useEffect(() => {
    setIsHydrated(true);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (isHydrated && !selectedOrderContext) {
      const timer = setTimeout(() => {
        if (!selectedOrderContext) router.push('/');
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [selectedOrderContext, router, isHydrated]);

  if (!isHydrated || settingsLoading) return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center">
      <div className="size-10 border-3 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
    </div>
  );

  if (!selectedOrderContext) {
    return (
      <div className="min-h-screen pt-20 pb-20 bg-[#020617] flex flex-col items-center justify-center text-center px-6">
        <div className="size-20 bg-white/5 rounded-3xl flex items-center justify-center mb-6 border border-white/10 shadow-2xl">
          <ShoppingBag className="size-10 text-amber-500" />
        </div>
        <h1 className="text-2xl font-bold mb-3 tracking-tight text-white">{t('No Package Selected', 'প্যাকেজ পাওয়া যায়নি')}</h1>
        <Link href="/" className="px-8 py-3.5 bg-amber-500 text-slate-950 font-bold rounded-xl shadow-lg hover:bg-amber-400 transition-all">
          {t('View VIP Packages', 'ভিআইপি প্যাকেজ দেখুন')}
        </Link>
      </div>
    );
  }

  // Safe normalization of product & plan objects
  const product = selectedOrderContext?.product || selectedOrderContext || {};
  const plan =
    selectedOrderContext?.plan ||
    selectedOrderContext?.selectedPlan ||
    product?.selectedPlan ||
    (Array.isArray(product?.plans) && product.plans.length > 0 ? product.plans[0] : null) ||
    { priceTk: 1500, originalPriceTk: 3500, nameEn: 'Lifetime Pass', nameBn: 'লাইফটাইম পাস' };

  const planPrice = Number(plan?.priceTk) || 1500;
  const originalPrice = Number(plan?.originalPriceTk) || planPrice;

  const { amount, currency } = isHydrated ? convertPrice(planPrice) : { amount: planPrice, currency: 'BDT' };

  const couponDiscountPct = couponValid?.discountPercent || 0;
  const discountBDT = Math.round(planPrice * couponDiscountPct / 100);
  const finalPriceBDT = planPrice - discountBDT;
  const originalPriceDisplay = isHydrated ? convertPrice(originalPrice) : { amount: originalPrice, currency: 'BDT' };
  const finalPriceDisplay = isHydrated ? convertPrice(finalPriceBDT) : { amount: finalPriceBDT, currency: 'BDT' };
  const discountDisplay = isHydrated ? convertPrice(discountBDT) : { amount: discountBDT, currency: 'BDT' };
  const sym = (c?: string) => c === 'BDT' ? '৳' : '$';

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(t('Number copied to clipboard!', 'নম্বর কপি করা হয়েছে!'));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.transactionId) {
      toast.error(t('Please fill in all required fields', 'সবগুলো প্রয়োজনীয় ফিল্ড পূরণ করুন'));
      return;
    }

    setIsSubmitting(true);

    try {
      const affiliateRef = typeof window !== 'undefined' ? (document.cookie.replace(/(?:(?:^|.*;\s*)affiliate_ref\s*\=\s*([^;]*).*$)|^.*$/, "$1") || localStorage.getItem('affiliate_ref') || '') : '';
      const payload: any = {
        productName: product?.titleEn || 'Pro Access VIP Package',
        plan: plan?.nameEn || 'Lifetime Pass',
        amount: couponValid ? finalPriceBDT : planPrice,
        originalAmount: planPrice,
        customerName: formData.name,
        customerPhone: formData.phone,
        telegramUsername: formData.telegram.replace('@', ''),
        paymentNumber: selectedMethod?.number || '',
        transactionId: formData.transactionId,
        screenshotUrl: formData.screenshot || '',
        status: 'Pending',
        couponCode: formData.couponCode || '',
        affiliateCode: affiliateRef || '',
        source: 'product',
      };
      if (couponValid) {
        payload.discountPercent = couponValid.discountPercent;
        payload.discountAmount = discountBDT;
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setOrderComplete(true);
        toast.success(t('Payment submitted successfully!', 'পেমেন্ট সাবমিট সফল হয়েছে!'));
      } else {
        toast.error(t('Failed to submit order', 'সাবমিট ব্যর্থ হয়েছে'));
      }
    } catch {
      toast.error(t('An error occurred', 'একটি সমস্যা দেখা দিয়েছে'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 lg:pt-24 pb-12 bg-[#020617] text-white selection:bg-amber-500/30 relative">
      <div className="shell max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header navigation bar */}
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>{t('Back to Store', 'স্টোরে ফিরে যান')}</span>
          </Link>

          <button
            type="button"
            onClick={toggleCurrency}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:border-amber-500/40 hover:text-white transition-all"
          >
            <CreditCard className="size-3.5 text-amber-500" />
            <span>{currentCurrency === 'BDT' ? '৳ BDT' : '$ USDT'}</span>
          </button>
        </div>

        {/* Main Grid: Left (Summary & Payment), Right (Verification Form) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

          {/* Left Column: Package Summary + Payment Methods */}
          <div className="lg:col-span-7 space-y-5">
            
            {/* Package Summary Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-6 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
                <div>
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">{t('Order Summary', 'অর্ডার সংক্ষেপ')}</h1>
                  <p className="text-xs text-slate-400 mt-0.5">{t('Review your selected plan', 'আপনার পছন্দ করা প্যাকেজ')}</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-2xs font-bold uppercase tracking-wider">
                  <Lock className="size-3" /> {t('SSL Encrypted', 'নিরাপদ')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 p-3.5 sm:p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
                <div className="flex items-center gap-3 min-w-0">
                  {product?.image ? (
                    <div className="relative size-14 sm:size-16 shrink-0 overflow-hidden rounded-lg border border-slate-800">
                      <img src={product.image} className="w-full h-full object-cover" alt={t(product?.titleEn || 'Product', product?.titleBn || 'প্রোডাক্ট')} />
                    </div>
                  ) : (
                    <div className="size-14 sm:size-16 shrink-0 grid place-items-center rounded-lg border border-slate-800 bg-slate-900 font-bold text-lg text-amber-500">
                      VIP
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-white truncate">{t(product?.titleEn || 'VIP Product', product?.titleBn || 'ভিআইপি প্রোডাক্ট')}</h3>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-2xs font-bold uppercase border border-amber-500/20">
                      {t(plan?.nameEn || 'Lifetime Pass', plan?.nameBn || 'লাইফটাইম পাস')}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {(originalPrice > planPrice) || couponValid ? (
                    <p className="text-xs text-slate-400 line-through">
                      {isHydrated ? (originalPrice > planPrice ? convertPrice(originalPrice).amount : originalPriceDisplay.amount) : originalPrice} {currency}
                    </p>
                  ) : null}
                  <p className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    {couponValid ? finalPriceDisplay.amount : amount} <span className="text-xs text-slate-400 font-normal">{couponValid ? finalPriceDisplay.currency : currency}</span>
                  </p>
                  {couponValid ? (
                    <span className="inline-block mt-1 text-2xs font-bold text-emerald-400">
                      {t('SAVE', 'সঞ্চয়')} {sym(discountDisplay.currency)}{discountDisplay.amount} ({couponDiscountPct}%)
                    </span>
                  ) : originalPrice > planPrice ? (
                    <span className="inline-block mt-1 text-2xs font-bold text-emerald-400">
                      {t('SAVE', 'সঞ্চয়')} {isHydrated ? convertPrice(originalPrice - planPrice).amount : (originalPrice - planPrice)} {currency}
                    </span>
                  ) : null}
                </div>
              </div>
            </motion.div>

            {/* Payment Method Selector */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-6 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">{t('Select Payment Method', 'পেমেন্ট মাধ্যম সিলেক্ট করুন')}</h2>
                  <p className="text-xs text-slate-400">{t('Send exact payment to the account below', 'নিচের অ্যাকাউন্টে পেমেন্ট সেন্ড করুন')}</p>
                </div>
                <Wallet className="size-5 text-amber-500" />
              </div>

              {/* Payment tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5">
                {enabledMethods.map((method: any) => {
                  const isSelected = selectedMethodId === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethodId(method.id)}
                      className={`relative p-3 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500/10 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                          : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className="size-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: method.color || '#F59E0B' }}
                        >
                          <span className="text-xs font-bold text-slate-950">{method.name.charAt(0)}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="block text-xs font-bold text-white truncate">{method.name}</span>
                          <span className="block text-[10px] text-slate-400 truncate">
                            {t(method.accountTypeEn || 'Personal', method.accountTypeBn || 'পার্সোনাল')}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Selected Payment Info */}
              <AnimatePresence mode="wait">
                {selectedMethod && (
                  <motion.div
                    key={selectedMethod.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-4"
                  >
                    <div className="p-4 sm:p-5 rounded-xl border border-amber-500/30 bg-slate-950/80 relative overflow-hidden">
                      <div
                        className="absolute top-0 left-0 bottom-0 w-1.5"
                        style={{ backgroundColor: selectedMethod.color || '#F59E0B' }}
                      />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-2xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                            {selectedMethod.name} {t('ACCOUNT / NUMBER', 'অ্যাকোউন্ট / নম্বর')}
                          </p>
                          <div className="flex items-center gap-3">
                            <span className="text-xl sm:text-2xl font-extrabold text-white font-mono tracking-tight">
                              {selectedMethod.number}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(selectedMethod.number)}
                              className="tap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold transition-all border border-amber-500/30"
                            >
                              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                              <span>{copied ? t('Copied!', 'কপি হয়েছে!') : t('Copy', 'কপি করুন')}</span>
                            </button>
                          </div>
                          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
                            <Smartphone className="size-3.5 text-amber-500 shrink-0" />
                            <span>{t('Type: ', 'টাইপ: ')}</span>
                            <strong className="text-slate-200">{t(selectedMethod.accountTypeEn, selectedMethod.accountTypeBn)}</strong>
                          </p>
                        </div>

                        {selectedMethod.qrCode ? (
                          <div className="size-24 shrink-0 bg-white p-1.5 rounded-xl border border-slate-700">
                            <img src={selectedMethod.qrCode} alt="QR" className="w-full h-full object-contain" />
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Step Instructions & Warning */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-950/40 border border-slate-800 space-y-2">
                        <h4 className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
                          <Info className="size-3.5 text-amber-500" />
                          {t(paymentSettings.instructionTitleEn || 'How to Pay?', paymentSettings.instructionTitleBn || 'কিভাবে পেমেন্ট করবেন?')}
                        </h4>
                        <ol className="space-y-1.5 text-xs text-slate-300">
                          <li className="flex items-start gap-2">
                            <span className="size-4 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold grid place-items-center shrink-0 mt-0.5">1</span>
                            <span>{t('Send money to the number above', 'উপরের নম্বরে টাকা পাঠাই')}</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="size-4 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold grid place-items-center shrink-0 mt-0.5">2</span>
                            <span>{t('Copy your Transaction ID (TrxID)', 'ট্রানজ্যাকশন আইডি কপি করুন')}</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="size-4 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold grid place-items-center shrink-0 mt-0.5">3</span>
                            <span>{t('Fill form and click Activate VIP', 'ফর্ম পূরণ করে সাবমিট করুন')}</span>
                          </li>
                        </ol>
                      </div>

                      <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1.5">
                        <h4 className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider">
                          <AlertCircle className="size-3.5 text-amber-500" />
                          {t('Important Note', 'গুরুত্বপূর্ণ নোট')}
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {t(
                            selectedMethod.warningTextEn || paymentSettings.warningTextEn || 'Please send the exact amount. Verification takes 5-15 minutes.',
                            selectedMethod.warningTextBn || paymentSettings.warningTextBn || 'সঠিক পরিমাণ টাকা পাঠান। যাচাই করতে ৫-১৫ মিনিট সময় লাগতে পারে।'
                          )}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Right Column: Order Verification Form */}
          <div className="lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-6 shadow-xl backdrop-blur-md lg:sticky lg:top-24"
            >
              <div className="mb-4 pb-3 border-b border-slate-800">
                <h2 className="text-lg font-bold text-white">{t('Verify Order', 'অর্ডার যাচাই')}</h2>
                <p className="text-xs text-slate-400">{t('Submit details for instant activation', 'ইনস্ট্যান্ট অ্যাক্টিভেশনের জন্য তথ্য দিন')}</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Full Name */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">{t('Your Name *', 'আপনার নাম *')}</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                    placeholder="e.g. Tanvir Hasan"
                  />
                </div>

                {/* Phone / Telegram Handle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">{t('Phone Number', 'ফোন নম্বর')}</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                      placeholder="017XXXXXXXX"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">{t('Telegram Handle', 'টেলিগ্রাম ইউজারনেম')}</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-500 font-bold text-xs">@</span>
                      <input
                        type="text"
                        value={formData.telegram}
                        onChange={(e) => setFormData({ ...formData, telegram: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                        placeholder="username"
                      />
                    </div>
                  </div>
                </div>

                {/* Coupon Code (Optional) */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">{t('Coupon Code (Optional)', 'কুপন কোড (ঐচ্ছিক)')}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formData.couponCode}
                      onChange={(e) => { setFormData({ ...formData, couponCode: e.target.value }); setCouponValid(null); }}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase text-white focus:outline-none focus:border-amber-500 transition-colors"
                      placeholder="PROVIP10"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!formData.couponCode) return;
                        setCouponChecking(true);
                        try {
                          const res = await fetch(`/api/affiliate/coupons/validate?code=${encodeURIComponent(formData.couponCode)}`);
                          if (res.ok) {
                            const d = await res.json();
                            if (d.valid) {
                              setCouponValid(d.coupon);
                              toast.success(`${d.coupon.discountPercent}% ${t('discount applied!', 'ডিসকাউন্ট যুক্ত হয়েছে!')}`);
                            } else {
                              setCouponValid(null);
                              toast.error(d.error || t('Invalid coupon', 'অকার্যকর কুপন'));
                            }
                          } else {
                            const err = await res.json();
                            setCouponValid(null);
                            toast.error(err.error || t('Invalid coupon', 'অকার্যকর কুপন'));
                          }
                        } catch {
                          setCouponValid(null);
                          toast.error(t('Failed to validate', 'যাচাই ব্যর্থ'));
                        } finally {
                          setCouponChecking(false);
                        }
                      }}
                      disabled={!formData.couponCode || couponChecking}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors disabled:opacity-50"
                    >
                      {couponChecking ? '...' : t('Apply', 'প্রয়োগ')}
                    </button>
                  </div>
                  {couponValid && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-center justify-between">
                      <span>{couponValid.discountPercent}% {t('Discount Applied', 'ডিসকাউন্ট যুক্ত হয়েছে')}</span>
                      <strong>-{sym(discountDisplay.currency)}{discountDisplay.amount}</strong>
                    </div>
                  )}
                </div>

                {/* Transaction ID */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">{t('Transaction / TRX ID *', 'ট্রানজ্যাকশন আইডি *')}</label>
                  <input
                    type="text"
                    required
                    value={formData.transactionId}
                    onChange={(e) => setFormData({ ...formData, transactionId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase text-white focus:outline-none focus:border-amber-500 transition-colors"
                    placeholder="e.g. TRX98271A3"
                  />
                </div>

                {/* Submit CTA Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="tap w-full mt-2 py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm uppercase tracking-wider shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="size-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>{t('Activate VIP Access', 'পেমেন্ট নিশ্চিত করুন')}</span>
                      <ChevronRight className="size-4" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-1.5 pt-2 text-2xs text-slate-400">
                  <ShieldCheck className="size-3.5 text-emerald-400" />
                  <span>{t('Admin Verification via Telegram within 5-15 mins', 'অ্যাডমিন ৫-১৫ মিনিটের মধ্যে টেলিগ্রামে ভেরিফাই করবেন')}</span>
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      <AnimatePresence>
        {orderComplete && (
          <div className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl space-y-4"
            >
              <div className="size-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="size-8" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white mb-1">
                  {t('Payment Submitted!', 'পেমেন্ট সাবমিট সফল হয়েছে!')}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {t("Our admin team is verifying your transaction. Access will be activated within 5-15 minutes.", "আমাদের টিম আপনার ট্রানজ্যাকশন যাচাই করছে। ৫-১৫ মিনিটের মধ্যে অ্যাক্সেস পেয়ে যাবেন।")}
                </p>
              </div>
              <div className="pt-2 space-y-2">
                <a
                  href={siteData?.site?.telegramLink || "https://t.me/Agent_47VIP"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap w-full py-3 px-4 rounded-xl bg-[#0088cc] hover:bg-[#0077bb] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <Send className="size-4" />
                  {t('Contact Admin on Telegram', 'টেলিগ্রামে সরাসরি মেসেজ দিন')}
                </a>
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="tap w-full py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  {t('Return to Home', 'হোমে ফিরে যান')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
