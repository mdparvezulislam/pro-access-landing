"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Crown,
  Globe,
  X,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

import { useCurrencyStore } from "@/store/useCurrencyStore";

/**
 * VIP checkout — extracted verbatim from VIPSection.tsx, which was 1,051 lines
 * holding the marketing section, the pricing comparison, this multi-step modal,
 * coupon validation, payment-method selection, localStorage session writing and
 * a redirect countdown.
 *
 * This file is loaded through next/dynamic with `ssr: false` from VIPSection,
 * so none of it — nor framer-motion's AnimatePresence — is in the initial
 * bundle for a visitor who never opens checkout.
 *
 * The request body sent to /api/vip/checkout is unchanged.
 */

function SendIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  );
}

function VIPCheckoutModal({
  plan,
  pricingTrack,
  onClose,
}: {
  plan: any;
  pricingTrack: string;
  onClose: () => void;
}) {
  const { currentCurrency } = useCurrencyStore();
  const [step, setStep] = useState<"form" | "instructions">("form");
  const [form, setForm] = useState({
    userName: "",
    phoneNumber: "",
    telegramUsername: "",
    transactionId: "",
    paymentMethodId: "",
    couponCode: "",
  });
  const [paymentSettings, setPaymentSettings] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [redirectCountdown, setRedirectCountdown] = useState(5);
  const [couponValid, setCouponValid] = useState<any>(null);
  const [couponChecking, setCouponChecking] = useState(false);

  const isOfficial = pricingTrack === "official";
  const rawStarterBDT = isOfficial ? plan.officialStarterBDT : plan.starterPriceBDT;
  const rawStarterUSDT = isOfficial ? plan.officialStarterUSDT : plan.starterPriceUSDT;
  const couponDiscountPct = couponValid?.discountPercent || 0;
  const discountBDT = Math.round(rawStarterBDT * couponDiscountPct / 100);
  const discountUSDT = Math.round(rawStarterUSDT * couponDiscountPct / 100);
  const finalStarterBDT = rawStarterBDT - discountBDT;
  const finalStarterUSDT = rawStarterUSDT - discountUSDT;
  const startPrice =
    currentCurrency === "BDT"
      ? (couponValid ? finalStarterBDT : rawStarterBDT)
      : (couponValid ? finalStarterUSDT : rawStarterUSDT);
  const hasDisc = isOfficial
    ? plan.enableDiscount && (plan.discountPercent ?? 0) > 0
    : plan.starterEnableDiscount && (plan.starterDiscountPercent ?? 0) > 0;
  const rawTotalBDT = hasDisc
    ? isOfficial
      ? (plan.discountPriceBDT ?? plan.officialPriceBDT)
      : (plan.starterDiscountPriceBDT ?? plan.starterOfficialBDT)
    : isOfficial
      ? (plan.officialPriceBDT ?? 0)
      : (plan.starterOfficialBDT ?? plan.officialPriceBDT ?? 0);
  const rawTotalUSDT = hasDisc
    ? isOfficial
      ? (plan.discountPriceUSDT ?? plan.officialPriceUSDT)
      : (plan.starterDiscountPriceUSDT ?? plan.starterOfficialUSDT)
    : isOfficial
      ? (plan.officialPriceUSDT ?? 0)
      : (plan.starterOfficialUSDT ?? plan.officialPriceUSDT ?? 0);
  const totalBDT = rawTotalBDT - discountBDT;
  const totalUSDT = rawTotalUSDT - discountUSDT;
  const totalPrice = currentCurrency === "BDT" ? totalBDT : totalUSDT;
  const symbol = currentCurrency === "BDT" ? "BDT" : "USDT";

  const activeMethods = paymentSettings?.methods?.filter((m: any) => m.enabled) || [];
  const selectedMethod = activeMethods.find((m: any) => m.id === form.paymentMethodId);

  useEffect(() => {
    fetch("/api/payment-settings")
      .then((res) => res.json())
      .then((data) => setPaymentSettings(data))
      .catch(() => {});
  }, []);

  const handleSubmit = async () => {
    if (!form.userName || !form.phoneNumber) return;
    if (!form.paymentMethodId) { alert("Please select a payment method"); return; }
    if (!form.transactionId) { alert("Please enter your transaction ID"); return; }
    setSubmitting(true);
    try {
      const affiliateRef = typeof window !== 'undefined' ? (document.cookie.replace(/(?:(?:^|.*;\s*)affiliate_ref\s*\=\s*([^;]*).*$)|^.*$/, "$1") || localStorage.getItem('affiliate_ref') || '') : '';
      const payload: any = {
        userName: form.userName,
        phoneNumber: form.phoneNumber,
        telegramUsername: form.telegramUsername,
        transactionId: form.transactionId,
        paymentMethod: selectedMethod?.name || "manual",
        paymentMethodId: form.paymentMethodId,
        pricingTrack,
        note: `Payment via ${selectedMethod?.name || "manual"} — ${selectedMethod?.number || ""}`,
        couponCode: form.couponCode || '',
        affiliateCode: affiliateRef || '',
      };

      const res = await fetch("/api/vip/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");

      localStorage.setItem(
        "vip-auth-session",
        JSON.stringify({
          memberId: data.memberId,
          accessCode: data.accessCode,
          membershipId: data.membershipId,
          userName: data.userName,
          status: data.status,
        }),
      );

      setResult(data);
      setStep("instructions");

      const interval = setInterval(() => {
        setRedirectCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            window.location.href = "/dashboard";
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-200 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xl overflow-y-auto" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-ink-950 rounded-[32px] sm:rounded-[48px] border border-white/10 p-4 sm:p-8 shadow-2xl my-4"
      >
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg sm:text-2xl font-black tracking-tight text-white">VIP Access</h3>
                <p className="text-[10px] sm:text-xs text-white/50 font-bold uppercase tracking-widest">
                  {isOfficial ? "Official Plan" : "Starter Plan"}
                </p>
              </div>
            </div>
          <button
            onClick={onClose}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white hover:text-amber-400 hover:border-amber-400/50 hover:bg-amber-500/10 shrink-0 transition-all"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {step === "form" && (
          <div className="space-y-5 sm:space-y-6">
            {/* Price Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 border border-amber-500/30 shadow-lg shadow-amber-500/10">
              {couponValid ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/60 font-black uppercase tracking-[2px]">Original Price</span>
                    <span className="text-white/40 line-through">{currentCurrency === 'BDT' ? rawStarterBDT.toLocaleString() : rawStarterUSDT.toLocaleString()} {symbol}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-success font-bold">Discount ({couponDiscountPct}%)</span>
                    <span className="text-success">-{currentCurrency === 'BDT' ? discountBDT.toLocaleString() : discountUSDT.toLocaleString()} {symbol}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-amber-500/20 pt-2">
                    <span className="text-white text-xs font-black uppercase tracking-[2px]">To Pay</span>
                    <span className="text-2xl sm:text-3xl font-black text-white">
                      {startPrice?.toLocaleString()} <span className="text-amber-400 text-base">{symbol}</span>
                    </span>
                  </div>
                  <p className="text-[9px] text-text-muted">via {couponValid.affiliateName}</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-white/60 text-xs font-black uppercase tracking-[2px]">To Pay</span>
                    <span className="text-2xl sm:text-3xl font-black text-white">
                      {startPrice?.toLocaleString()} <span className="text-amber-400 text-base">{symbol}</span>
                    </span>
                  </div>
                  {plan.enableInstallments && (
                    <div className="flex items-center justify-between py-3 border-t border-amber-500/10 text-[11px] text-white/60">
                      <span>Start from</span>
                      <span className="text-white font-bold">{startPrice?.toLocaleString()} {symbol}</span>
                    </div>
                  )}
                </>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-amber-500/10">
                <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Total Plan</span>
                <span className="text-base font-black text-white">
                  {totalPrice?.toLocaleString()} {symbol}
                </span>
              </div>
            </div>

            {/* Personal Info */}
            <div className="space-y-3 sm:space-y-4">
              <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                Your Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <input type="text" value={form.userName} onChange={(e) => setForm({ ...form, userName: e.target.value })} placeholder="Your Name *"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-3.5 sm:p-4 text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all" />
                <input type="tel" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} placeholder="Phone Number *"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-3.5 sm:p-4 text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all" />
              </div>
              <input type="text" value={form.telegramUsername} onChange={(e) => setForm({ ...form, telegramUsername: e.target.value })} placeholder="Telegram Username (optional)"
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-3.5 sm:p-4 text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all" />
            </div>

            {/* Payment Methods */}
            <div>
              <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40 mb-3">
                Select Payment Method *
              </p>
              {activeMethods.length === 0 ? (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
                  <p className="text-amber-400 text-xs font-bold">No payment methods available. Contact admin.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeMethods.map((method: any) => {
                    const isSelected = form.paymentMethodId === method.id;
                    return (
                      <button
                        key={method.id}
                        onClick={() => setForm({ ...form, paymentMethodId: method.id })}
                        className={`relative text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all ${isSelected
                          ? "border-amber-500 bg-amber-500/10 shadow-lg shadow-amber-500/10"
                          : "border-white/10 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/20"
                          }`}
                      >
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                          </div>
                        )}
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${isSelected ? "bg-amber-500 text-white" : "bg-white/10 text-white/60"}`}>
                            {method.name?.charAt(0) || "?"}
                          </div>
                          <div>
                            <p className="text-sm font-black text-white">{method.name}</p>
                            {method.accountTypeEn && (
                              <p className="text-[9px] text-white/50 uppercase tracking-wider">{method.accountTypeEn}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="text-base font-mono font-black text-amber-400 tracking-wider break-all">{method.number}</p>
                          <button onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(method.number); toast.success("Copied!"); }}
                            className="shrink-0 w-7 h-7 rounded-lg bg-white/5 hover:bg-amber-500 hover:text-white flex items-center justify-center text-white/40 hover:text-white transition-all border border-white/10"
                            title="Copy number">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {method.accountHolder && (
                          <p className="text-[10px] text-white/50 mt-1">{method.accountHolder}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Payment Info from Settings */}
            {selectedMethod && (
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                {selectedMethod.instructionsEn && (
                  <p className="text-xs text-white/70 leading-relaxed">{selectedMethod.instructionsEn}</p>
                )}
                {selectedMethod.warningTextEn && (
                  <p className="text-[10px] text-red-400 font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3 shrink-0" /> {selectedMethod.warningTextEn}
                  </p>
                )}
                {selectedMethod.qrCode && (
                  /* `unoptimized`: the QR points at an arbitrary admin-supplied
                     host that next.config.ts cannot allowlist ahead of time, and
                     re-encoding a QR risks destroying its scannability. */
                  <Image
                    src={selectedMethod.qrCode}
                    alt="Payment QR code"
                    width={96}
                    height={96}
                    unoptimized
                    className="mx-auto mt-2 size-24 rounded-xl"
                  />
                )}
              </div>
            )}

            {/* Coupon Code */}
            <div>
              <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40 mb-2">
                Coupon Code (optional)
              </p>
              <div className="flex gap-2">
                <input type="text" value={form.couponCode} onChange={(e) => { setForm({ ...form, couponCode: e.target.value }); setCouponValid(null); }}
                  placeholder="Enter coupon code"
                  className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-3.5 sm:p-4 text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all uppercase" />
                <button type="button" onClick={async () => {
                  if (!form.couponCode) return;
                  setCouponChecking(true);
                  try {
                    const res = await fetch(`/api/affiliate/coupons/validate?code=${encodeURIComponent(form.couponCode)}`);
                    if (res.ok) {
                      const data = await res.json();
                      if (data.valid) { setCouponValid(data.coupon); toast.success(`${data.coupon.discountPercent}% discount applied!`); }
                      else { setCouponValid(null); toast.error('Invalid coupon'); }
                    } else { setCouponValid(null); toast.error('Invalid coupon'); }
                  } catch { setCouponValid(null); toast.error('Failed to validate'); }
                  finally { setCouponChecking(false); }
                }} disabled={!form.couponCode || couponChecking}
                  className="px-5 py-3.5 sm:py-4 rounded-2xl bg-amber-500 text-white text-xs font-black uppercase tracking-widest hover:bg-amber-600 transition-all disabled:opacity-50">
                  {couponChecking ? '...' : 'Apply'}
                </button>
              </div>
              {couponValid && (
                <div className="mt-2 p-3 rounded-xl bg-success/10 border border-success/20 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-white/60 font-bold">Original</span>
                    <span className="text-white/50 line-through">{currentCurrency === 'BDT' ? rawStarterBDT.toLocaleString() : rawStarterUSDT.toLocaleString()} {symbol}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-success font-bold">Discount ({couponValid.discountPercent}%)</span>
                    <span className="text-success">-{currentCurrency === 'BDT' ? discountBDT.toLocaleString() : discountUSDT.toLocaleString()} {symbol}</span>
                  </div>
                  <div className="border-t border-success/20 pt-1 flex items-center justify-between font-black">
                    <span className="text-white">To Pay</span>
                    <span className="text-white">{startPrice?.toLocaleString()} {symbol}</span>
                  </div>
                  <p className="text-[9px] text-text-muted pt-0.5">via {couponValid.affiliateName}</p>
                </div>
              )}
            </div>

            {/* TRX ID */}
            <div>
              <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40 mb-2">
                Transaction / TRX ID *
              </p>
              <input type="text" value={form.transactionId} onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                placeholder="Enter your transaction ID"
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-3.5 sm:p-4 text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all" />
            </div>

            {/* Global payment instructions */}
            {paymentSettings?.instructionsEn && paymentSettings.instructionsEn.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10">
                <p className="text-[9px] text-amber-400 font-black uppercase tracking-widest mb-2">
                  {paymentSettings.instructionTitleEn || "Payment Instructions"}
                </p>
                <ol className="space-y-1">
                  {paymentSettings.instructionsEn.map((inst: string, i: number) => (
                    <li key={i} className="text-[11px] text-white/60 flex items-start gap-2">
                      <span className="text-amber-400 font-black mt-0.5">{i + 1}.</span>
                      {inst}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {paymentSettings?.warningTextEn && (
              <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/10">
                <p className="text-[10px] text-red-400 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {paymentSettings.warningTextEn}
                </p>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <p className="text-white text-[11px] sm:text-xs font-bold flex items-center gap-2">
                <Globe className="w-4 h-4 shrink-0 text-amber-400" />
                After submitting, you will get dashboard access to track your membership.
              </p>
            </div>

            <button onClick={handleSubmit} disabled={submitting}
              className="w-full py-4 sm:py-5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-black uppercase text-[10px] sm:text-xs tracking-widest hover:from-amber-600 hover:to-yellow-700 hover:scale-[1.02] transition-all duration-300 shadow-xl shadow-amber-500/20 disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-3 group">
              {submitting ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Processing...
                </span>
              ) : (
                <>
                  <span>{selectedMethod ? `Pay ${startPrice?.toLocaleString()} ${symbol}${couponValid ? ` (SAVE ${couponDiscountPct}%)` : ''}` : `Get VIP Access — ${startPrice?.toLocaleString()} ${symbol}${couponValid ? ` (SAVE ${couponDiscountPct}%)` : ''}`}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </div>
        )}

        {step === "instructions" && result && (
          <div className="space-y-5 sm:space-y-6">
            <div className="p-5 sm:p-6 rounded-2xl bg-success/10 border border-success/20 text-center">
              <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12 text-success mx-auto mb-3" />
              <h4 className="text-lg sm:text-xl font-black text-success mb-1">Membership Created!</h4>
              <p className="text-xs sm:text-sm text-white/70">
                Your membership ID:{" "}
                <span className="text-amber-500 font-black">{result.membershipId}</span>
              </p>
              <p className="text-[10px] sm:text-xs text-white/70 mt-1">
                Save your Access Code:{" "}
                <span className="text-amber-500 font-black">{result.accessCode}</span>
              </p>
            </div>
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 border border-amber-500/30 shadow-lg shadow-amber-500/10">
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-amber-400 mb-3 border-b border-amber-500/10 pb-3">
                Payment Required
              </p>
              {selectedMethod && (
                <div className="mb-4 p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                  <p className="text-[11px] text-white/60">Send to: <span className="text-white font-bold">{selectedMethod.name}</span></p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-mono font-black text-amber-400">{selectedMethod.number}</p>
                    <button onClick={() => { navigator.clipboard.writeText(selectedMethod.number); toast.success("Copied!"); }}
                      className="shrink-0 w-7 h-7 rounded-lg bg-white/5 hover:bg-amber-500 hover:text-white flex items-center justify-center text-white/40 hover:text-white transition-all border border-white/10"
                      title="Copy number">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {selectedMethod.accountHolder && (
                    <p className="text-[10px] text-white/60">A/C: {selectedMethod.accountHolder}</p>
                  )}
                </div>
              )}
              <p className="text-xs sm:text-sm text-white font-bold mb-4">
                Send <span className="text-amber-400">{startPrice?.toLocaleString()} {symbol}</span> to activate your membership
              </p>
              {plan.telegramLink && (
                <a href={plan.telegramLink} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0088cc]/10 border border-[#0088cc]/30 text-[#0088cc] text-[10px] sm:text-xs font-bold hover:bg-[#0088cc] hover:text-white transition-all">
                  <SendIcon /> Contact Admin on Telegram
                </a>
              )}
            </div>
            <a href="/dashboard"
              className="block w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-black uppercase text-[10px] sm:text-xs tracking-widest hover:from-amber-600 hover:to-yellow-700 transition-all shadow-lg shadow-amber-500/20 text-center">
              Go to Dashboard ({redirectCountdown}s)
            </a>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default VIPCheckoutModal;
