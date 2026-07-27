"use client";

import React, { useState, useEffect } from "react";
import {
  useProducts,
  useUpdateProduct,
  useDeleteProduct,
} from "@/hooks/useCMS";
import {
  Package,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  Layers,
  Check,
  Type,
  Info,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export default function ProductsTab() {
  const { data: products, isLoading } = useProducts();
  const { mutate: updateProduct } = useUpdateProduct();
  const { mutate: deleteProduct } = useDeleteProduct();
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [activeEditorTab, setActiveEditorTab] = useState("general");
  const [showTemplates, setShowTemplates] = useState(false);

  const templates = [
    {
      id: "method-hub",
      name: "Method Hub - Lifetime Access",
      data: {
        titleEn: "Method Hub - Lifetime Access",
        titleBn: "মেথড হাব - লাইফটাইম অ্যাক্সেস",
        subtitleEn: "100+ Secret Working Methods & Payment Gateway Solutions Hub",
        subtitleBn: "১০০+ সিক্রেট ওয়ার্কিং মেথড এবং পেমেন্ট গেটওয়ে সমাধান হাব",
        badgeEn: "🔥 Best Seller",
        badgeBn: "🔥 বেস্ট সেলার",
        shortDescriptionEn: "Unlock proven monetization blueprints, Stripe/PayPal verification guides, and ready-to-sell digital products.",
        shortDescriptionBn: "প্রমাণিত মনিটাইজেশন ব্লুপ্রিন্ট, স্ট্রাইপ/পেপাল ভেরিফিকেশন গাইড এবং রেডি-টু-সেল ডিজিটাল প্রোডাক্ট পান।",
        buttonTextEn: "Get Lifetime Access",
        buttonTextBn: "লাইফটাইম অ্যাক্সেস নিন",
        telegramLink: "https://t.me/Agent_47VIP",
        image: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=2070&auto=format&fit=crop",
        slug: "method-hub",
        plans: [
          { id: "p1-m1", nameEn: "Monthly Access", nameBn: "মাসিক অ্যাক্সেস", priceTk: 699, originalPriceTk: 999, duration: "Monthly" },
          { id: "p1-y1", nameEn: "Yearly Access", nameBn: "বার্ষিক অ্যাক্সেস", priceTk: 5000, originalPriceTk: 6500, duration: "Yearly" },
          { id: "p1-l1", nameEn: "Lifetime Access", nameBn: "লাইফটাইম অ্যাক্সেস", priceTk: 1500, originalPriceTk: 3500, duration: "Lifetime", isPopular: true }
        ],
        bulletPoints: [
          { id: "b1-1", textEn: "100+ Tested & 100% Working Secret Methods", textBn: "১০০+ টেস্টেড এবং ১০০% ওয়ার্কিং সিক্রেট মেথড", visible: true, order: 1, highlighted: true },
          { id: "b1-2", textEn: "International Payment Gateway Unlock (Stripe / PayPal)", textBn: "আন্তর্জাতিক পেমেন্ট গেটওয়ে আনলক (Stripe / PayPal)", visible: true, order: 2, highlighted: true },
          { id: "b1-3", textEn: "Ready-To-Sell High-Ticket Digital Bundles", textBn: "রেডি-টু-সেল হাই-টিকিট ডিজিটাল বান্ডেল", visible: true, order: 3, highlighted: true }
        ],
        features: [
          { id: "f1-1", textEn: "Gemini Pro + 5TB Drive (12 Months)", textBn: "জেমিনি প্রো + ৫টিবি ড্রাইভ (১২ মাস)", visible: true, highlighted: true, order: 1, includedInPlanIds: ["p1-m1", "p1-y1", "p1-l1"] }
        ],
        visible: true,
      }
    },
    {
      id: "vip-batch",
      name: "VIP Mastermind & Mentorship Batch",
      data: {
        titleEn: "VIP Mastermind & Mentorship Batch",
        titleBn: "ভিআইপি মাস্টারমাইন্ড এবং মেন্টরশিপ ব্যাচ",
        subtitleEn: "1-on-1 Guidance, Private Community & High-Income Secret Blueprints",
        subtitleBn: "১-অন-১ গাইডেন্স, প্রাইভেট কমিউনিটি এবং হাই-ইনকাম সিক্রেট ব্লুপ্রিন্ট",
        badgeEn: "⭐ VIP Exclusive",
        badgeBn: "⭐ ভিআইপি এক্সক্লুসিভ",
        shortDescriptionEn: "Get direct mentorship from top digital entrepreneurs, join our private Telegram VIP circle, and master high-income skills.",
        shortDescriptionBn: "শীর্ষস্থানীয় ডিজিটাল উদ্যোক্তাদের থেকে সরাসরি মেন্টরশিপ পান, প্রাইভেট টেলিগ্রাম ভিআইপি সার্কেলে যোগ দিন এবং হাই-ইনকাম স্কিল অর্জন করুন।",
        buttonTextEn: "Join VIP Batch",
        buttonTextBn: "ভিআইপি ব্যাচে যোগ দিন",
        telegramLink: "https://t.me/Agent_47VIP",
        image: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=2070&auto=format&fit=crop",
        slug: "vip-mastermind-batch",
        plans: [
          { id: "p2-q1", nameEn: "Quarterly Mentorship", nameBn: "ত্রৈমাসিক মেন্টরশিপ", priceTk: 1999, originalPriceTk: 3000, duration: "Quarterly" },
          { id: "p2-y1", nameEn: "Yearly Mentorship", nameBn: "বার্ষিক মেন্টরশিপ", priceTk: 4999, originalPriceTk: 8000, duration: "Yearly" },
          { id: "p2-l1", nameEn: "Lifetime Mentorship", nameBn: "লাইফটাইম মেন্টরশিপ", priceTk: 8500, originalPriceTk: 15000, duration: "Lifetime", isPopular: true }
        ],
        bulletPoints: [
          { id: "b2-1", textEn: "Direct 1-on-1 Mentorship & Strategy Support", textBn: "সরাসরি ১-অন-১ মেন্টরশিপ এবং স্ট্র্যাটেজি সাপোর্ট", visible: true, order: 1, highlighted: true },
          { id: "b2-2", textEn: "Private Telegram VIP Secret Circle Access", textBn: "প্রাইভেট টেলিগ্রাম ভিআইপি সিক্রেট সার্কেল অ্যাক্সেস", visible: true, order: 2, highlighted: true }
        ],
        features: [
          { id: "f2-1", textEn: "Weekly 1-on-1 Audit Calls", textBn: "সাপ্তাহিক ১-অন-১ অডিট কল", visible: true, highlighted: true, order: 1, includedInPlanIds: ["p2-y1", "p2-l1"] }
        ],
        visible: true,
      }
    },
    {
      id: "ai-bundle",
      name: "Ultimate Premium AI & Tools Suite",
      data: {
        titleEn: "Ultimate Premium AI & Tools Suite",
        titleBn: "আলটিমেট প্রিমিয়াম এআই ও টুলস বান্ডেল",
        subtitleEn: "ChatGPT Plus, Gemini Pro 5TB, Canva Pro & Creative Suite",
        subtitleBn: "চ্যাটজিপিটি প্লাস, জেমিনি প্রো ৫টিবি, ক্যানভা প্রো ও ক্রিয়েটিভ স্যুট",
        badgeEn: "⚡ Top Trending",
        badgeBn: "⚡ সেরা ট্রেন্ডিং",
        shortDescriptionEn: "Access all world-class AI models, graphics design suites, and cloud storage accounts at up to 80% off standard pricing.",
        shortDescriptionBn: "প্রমিত মূল্যের চেয়ে ৮০% পর্যন্ত ছাড়ে বিশ্বের সেরা এআই মডেল, গ্রাফিক্স ডিজাইন স্যুট এবং ক্লাউড স্টোরেজ অ্যাকাউন্ট অ্যাক্সেস করুন।",
        buttonTextEn: "Get AI Tools Suite",
        buttonTextBn: "এআই টুলস বান্ডেল নিন",
        telegramLink: "https://t.me/Agent_47VIP",
        image: "https://images.unsplash.com/photo-1677442136019-21780efad99a?q=80&w=2070&auto=format&fit=crop",
        slug: "premium-ai-tools-suite",
        plans: [
          { id: "p3-m6", nameEn: "6 Months Pass", nameBn: "৬ মাসের পাস", priceTk: 999, originalPriceTk: 1999, duration: "6 Months" },
          { id: "p3-y1", nameEn: "1 Year Pass", nameBn: "১ বছরের পাস", priceTk: 1899, originalPriceTk: 3500, duration: "Yearly", isPopular: true },
          { id: "p3-y3", nameEn: "3 Years Ultimate", nameBn: "৩ বছরের আলটিমেট পাস", priceTk: 3499, originalPriceTk: 6000, duration: "3 Years" }
        ],
        bulletPoints: [
          { id: "b3-1", textEn: "ChatGPT Plus (GPT-4o & Canvas Access)", textBn: "চ্যাটজিপিটি প্লাস (GPT-4o এবং Canvas অ্যাক্সেস)", visible: true, order: 1, highlighted: true },
          { id: "b3-2", textEn: "Google Gemini Advanced + 5TB Cloud Drive", textBn: "গুগল জেমিনি অ্যাডভান্সড + ৫টিবি ক্লাউড ড্রাইভ", visible: true, order: 2, highlighted: true }
        ],
        features: [
          { id: "f3-1", textEn: "99.9% Uptime SLA Guaranteed", textBn: "৯৯.৯% আপটাইম গ্যারান্টি", visible: true, highlighted: true, order: 1, includedInPlanIds: ["p3-m6", "p3-y1", "p3-y3"] }
        ],
        visible: true,
      }
    }
  ];

  const handleToggleVisibility = (product: any) => {
    updateProduct({ ...product, visible: !product.visible }, {
      onSuccess: () => toast.success("Visibility updated"),
      onError: () => toast.error("Update failed")
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      deleteProduct(id, {
        onSuccess: () => toast.success("Product deleted"),
        onError: () => toast.error("Delete failed")
      });
    }
  };

  const handleSave = () => {
    updateProduct(editingProduct, {
      onSuccess: () => {
        toast.success("Product saved successfully!");
        setEditingProduct(null);
      },
      onError: (err: any) => {
        console.error("Save error:", err);
        toast.error("Failed to save product. Check all fields.");
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-xl animate-spin" />
      </div>
    );
  }

  const sortedProducts = [...(products || [])].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-12 pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div>
          <h2 className="text-5xl font-black tracking-tighter mb-2">Product Vault</h2>
          <p className="text-text-muted font-black uppercase text-[10px] tracking-[4px]">
            Manage premium packages and feature plans
          </p>
        </div>

        <div className="flex items-center gap-4 relative">
          <button
            onClick={() => setShowTemplates(!showTemplates)}
            className="bg-white/5 hover:bg-white/10 text-white px-6 py-6 rounded-[32px] font-black uppercase text-xs tracking-widest transition-all border border-white/10 flex items-center gap-3"
          >
            <Layers className="w-5 h-5" />
            Templates
          </button>
          
          <AnimatePresence>
            {showTemplates && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute top-full mt-2 right-0 w-64 bg-[#020617] border border-white/10 rounded-2xl p-2 z-50 shadow-2xl"
              >
                {templates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setEditingProduct({ ...t.data, order: (products?.length || 0) + 1 });
                      setActiveEditorTab("general");
                      setShowTemplates(false);
                    }}
                    className="w-full text-left px-4 py-3 rounded-xl hover:bg-white/5 text-sm font-bold text-white transition-all flex flex-col"
                  >
                    <span>{t.name}</span>
                    <span className="text-[10px] text-text-muted font-normal uppercase tracking-widest mt-1">Use Template</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => {
              setEditingProduct({
                titleEn: "",
                titleBn: "",
                subtitleEn: "",
                subtitleBn: "",
                badgeEn: "Premium",
                badgeBn: "প্রিমিয়াম",
                shortDescriptionEn: "",
                shortDescriptionBn: "",
                buttonTextEn: "Buy Now",
                buttonTextBn: "এখনই কিনুন",
                telegramLink: "",
                image: "",
                slug: "",
                plans: [],
                features: [],
                bulletPoints: [],
                visible: true,
                order: (products?.length || 0) + 1,
              });
              setActiveEditorTab("general");
            }}
            className="bg-primary hover:bg-primary-light text-white px-10 py-6 rounded-[32px] font-black uppercase text-xs tracking-widest transition-all glow-btn shadow-xl shadow-primary/20 flex items-center gap-3 group"
          >
            <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
            Create New Product
          </button>
        </div>
      </div>

      {/* Product List */}
      <div className="grid grid-cols-1 gap-6">
        {sortedProducts.map((product, idx) => (
          <ProductCard
            key={product._id}
            product={product}
            idx={idx}
            onEdit={() => setEditingProduct(JSON.parse(JSON.stringify(product)))}
            onToggleVisibility={() => handleToggleVisibility(product)}
            onDelete={() => handleDelete(product._id)}
            onDuplicate={() => {
              const duplicated = JSON.parse(JSON.stringify(product));
              delete duplicated._id;
              duplicated.titleEn = `${duplicated.titleEn} (Copy)`;
              duplicated.slug = `${duplicated.slug}-copy-${Date.now()}`;
              duplicated.order = (products?.length || 0) + 1;
              setEditingProduct(duplicated);
              setActiveEditorTab("general");
            }}
          />
        ))}
      </div>

      {/* Editor Modal */}
      <AnimatePresence>
        {editingProduct && (
          <ProductEditor
            product={editingProduct}
            activeTab={activeEditorTab}
            setActiveTab={setActiveEditorTab}
            setProduct={setEditingProduct}
            onClose={() => setEditingProduct(null)}
            onSave={handleSave}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Subcomponents ---

function ProductCard({ product, idx, onEdit, onToggleVisibility, onDelete, onDuplicate }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.1 }}
      className={`glass-card rounded-[40px] p-6 lg:p-8 border-white/5 relative overflow-hidden group ${!product.visible ? "opacity-60" : ""}`}
    >
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 blur-[120px] rounded-full -mr-48 -mt-48 transition-all group-hover:bg-primary/10" />

      <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center">
        {/* Product Image */}
        <div className="w-24 h-24 md:w-32 md:h-32 rounded-3xl bg-white/5 border border-white/10 overflow-hidden flex-shrink-0">
          <img src={product.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={product.titleEn} />
        </div>

        {/* Product Info */}
        <div className="flex-1 text-center md:text-left space-y-2">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
            <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-black uppercase tracking-widest">
              {product.badgeEn}
            </span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/40 text-[9px] font-black uppercase tracking-widest">
              {product.slug}
            </span>
          </div>
          <h3 className="text-2xl font-black tracking-tight text-white">{product.titleEn}</h3>
          <p className="text-text-muted text-sm font-medium line-clamp-2 max-w-2xl">{product.shortDescriptionEn}</p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleVisibility}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border ${product.visible ? "bg-success/10 text-success border-success/20" : "bg-red-500/10 text-red-500 border-red-500/20"
              }`}
          >
            {product.visible ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
          </button>
          <button
            onClick={onDuplicate}
            className="w-12 h-12 rounded-2xl bg-white/5 text-info hover:bg-info hover:text-white transition-all flex items-center justify-center border border-white/10"
            title="Duplicate Product"
          >
            <Layers className="w-5 h-5" />
          </button>
          <button
            onClick={onEdit}
            className="w-12 h-12 rounded-2xl bg-white/5 text-text-primary hover:bg-primary hover:text-white transition-all flex items-center justify-center border border-white/10"
          >
            <Edit3 className="w-5 h-5" />
          </button>
          <button
            onClick={onDelete}
            className="w-12 h-12 rounded-2xl bg-white/5 text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center border border-white/10"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function ProductEditor({ product, activeTab, setActiveTab, setProduct, onClose, onSave }: any) {
  const tabs = [
    { id: "general", label: "General", icon: Info },
    { id: "plans", label: "Plans", icon: Layers },
    { id: "bullets", label: "Bullet Points", icon: Type },
    { id: "features", label: "Features", icon: Sparkles },
  ];

  const updateProduct = (field: string, val: any) => {
    setProduct({ ...product, [field]: val });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-10 bg-black/80 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-7xl h-[90vh] bg-[#020617] rounded-[48px] border border-white/10 flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Modal Header */}
        <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-2xl font-black tracking-tight text-white">{product._id ? "Edit Product" : "New Product"}</h3>
              <p className="text-text-muted text-xs font-bold uppercase tracking-widest">{product.titleEn || "Draft"}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="text-text-muted hover:text-white font-bold text-sm tracking-widest uppercase px-6"
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              className="bg-primary text-white px-10 py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-primary-light transition-all shadow-xl shadow-primary/20 flex items-center gap-2"
            >
              <Check className="w-4 h-4" /> Save Product
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar Tabs */}
          <div className="w-72 border-r border-white/5 p-6 bg-white/[0.01] flex flex-col gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 p-4 rounded-2xl transition-all group ${isActive ? "bg-primary text-white" : "text-text-muted hover:bg-white/5 hover:text-white"
                    }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-white" : "group-hover:text-primary"}`} />
                  <span className="font-bold text-sm">{tab.label}</span>
                  {isActive && <ChevronRight className="w-4 h-4 ml-auto" />}
                </button>
              );
            })}
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-10 custom-scrollbar bg-[#020617]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === "general" && <GeneralEditor product={product} onChange={updateProduct} />}
                {activeTab === "plans" && <PlansEditor product={product} onChange={updateProduct} />}
                {activeTab === "bullets" && <BulletsEditor product={product} onChange={updateProduct} />}
                {activeTab === "features" && <FeaturesEditor product={product} onChange={updateProduct} />}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// --- Editor Tabs Components ---

function InputField({ label, value, onChange, placeholder, type = "text", multiline = false }: any) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black uppercase tracking-[2px] text-text-muted ml-1">{label}</label>
      {multiline ? (
        <textarea
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="admin-input min-h-[120px] w-full text-white placeholder:text-white/10"
        />
      ) : (
        <input
          type={type}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="admin-input w-full text-white placeholder:text-white/10"
        />
      )}
    </div>
  );
}

function GeneralEditor({ product, onChange }: any) {
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-8">
          <h4 className="text-primary font-black text-xs uppercase tracking-[3px] border-l-4 border-primary pl-4">English Core</h4>
          <InputField label="Product Title" value={product.titleEn} onChange={(v: any) => onChange("titleEn", v)} />
          <InputField label="Hero Badge" value={product.badgeEn} onChange={(v: any) => onChange("badgeEn", v)} />
          <InputField label="Short Description" value={product.shortDescriptionEn} onChange={(v: any) => onChange("shortDescriptionEn", v)} multiline />
          <InputField label="Button Text" value={product.buttonTextEn} onChange={(v: any) => onChange("buttonTextEn", v)} />
        </div>
        <div className="space-y-8">
          <h4 className="text-secondary font-black text-xs uppercase tracking-[3px] border-l-4 border-secondary pl-4">Bangla Core</h4>
          <InputField label="পণ্য টাইটেল" value={product.titleBn} onChange={(v: any) => onChange("titleBn", v)} />
          <InputField label="হিরো ব্যাজ" value={product.badgeBn} onChange={(v: any) => onChange("badgeBn", v)} />
          <InputField label="সংক্ষিপ্ত বর্ণনা" value={product.shortDescriptionBn} onChange={(v: any) => onChange("shortDescriptionBn", v)} multiline />
          <InputField label="বাটন টেক্সট" value={product.buttonTextBn} onChange={(v: any) => onChange("buttonTextBn", v)} />
        </div>
      </div>

      <div className="pt-10 border-t border-white/5 space-y-8">
        <h4 className="text-info font-black text-xs uppercase tracking-[3px] border-l-4 border-info pl-4">Links & Media</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <InputField label="Unique Slug" value={product.slug} onChange={(v: any) => onChange("slug", v)} placeholder="e.g. canva-pro" />
            <button 
              onClick={() => {
                const autoSlug = (product.titleEn || "").toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
                onChange("slug", autoSlug);
                toast.success("Slug auto-generated!");
              }}
              className="text-[10px] text-info font-bold uppercase tracking-widest hover:underline"
            >
              Auto Generate Slug
            </button>
          </div>
          <InputField label="Image URL" value={product.image} onChange={(v: any) => onChange("image", v)} />
          <InputField label="Telegram Link" value={product.telegramLink} onChange={(v: any) => onChange("telegramLink", v)} />
          <InputField label="Telegram Post Link" value={product.tgPostLink} onChange={(v: any) => onChange("tgPostLink", v)} placeholder="https://t.me/proaccess/123" />
        </div>
      </div>
    </div>
  );
}

function PlansEditor({ product, onChange }: any) {
  const addPlan = () => {
    const newPlan = { id: Date.now().toString(), nameEn: "New Plan", nameBn: "নতুন প্ল্যান", priceTk: "0", originalPriceTk: "0", duration: "Monthly", isPopular: false };
    onChange("plans", [...product.plans, newPlan]);
  };

  const updatePlan = (id: string, field: string, val: any) => {
    onChange("plans", product.plans.map((p: any) => p.id === id ? { ...p, [field]: val } : p));
  };

  const removePlan = (id: string) => {
    onChange("plans", product.plans.filter((p: any) => p.id !== id));
  };

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h4 className="text-primary font-black text-xs uppercase tracking-[3px] border-l-4 border-primary pl-4">Pricing Strategies</h4>
        <button onClick={addPlan} className="bg-white/5 text-white px-6 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 hover:bg-primary transition-all">
          <Plus className="w-4 h-4" /> Add Pricing Plan
        </button>
      </div>

      <div className="space-y-8">
        {product.plans.map((plan: any, idx: number) => (
          <div key={plan.id} className="p-8 rounded-[32px] bg-white/[0.02] border border-white/5 relative group">
            <div className="absolute top-4 right-4 flex items-center gap-3">
              <button
                onClick={() => updatePlan(plan.id, "isPopular", !plan.isPopular)}
                className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${plan.isPopular ? "bg-amber-500/10 text-amber-500 border-amber-500/20" : "bg-white/5 text-white/20 border-white/10"
                  }`}
              >
                {plan.isPopular ? "Popular Choice" : "Mark Popular"}
              </button>
              <button onClick={() => removePlan(plan.id)} className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div className="space-y-6">
                <InputField label="Plan Name (EN)" value={plan.nameEn} onChange={(v: any) => updatePlan(plan.id, "nameEn", v)} />
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[2px] text-text-muted ml-1">Duration Type</label>
                  <select
                    value={plan.duration || "Monthly"}
                    onChange={(e) => updatePlan(plan.id, "duration", e.target.value)}
                    className="admin-input w-full text-white bg-[#020617] border-white/10"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Lifetime">Lifetime</option>
                  </select>
                </div>
              </div>
              <div className="space-y-6">
                <InputField label="প্ল্যান নাম (BN)" value={plan.nameBn} onChange={(v: any) => updatePlan(plan.id, "nameBn", v)} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <InputField label="Sale Price (TK)" value={plan.priceTk} onChange={(v: any) => updatePlan(plan.id, "priceTk", v)} />
              <InputField label="Regular Price (TK)" value={plan.originalPriceTk} onChange={(v: any) => updatePlan(plan.id, "originalPriceTk", v)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}



function FeaturesEditor({ product, onChange }: any) {
  const [mode, setMode] = useState<"textarea" | "list">("list");
  const [bulkEn, setBulkEn] = useState("");
  const [bulkBn, setBulkBn] = useState("");

  const features = product.features || [];

  useEffect(() => {
    if (mode === "textarea") {
      setBulkEn(features.map((f: any) => f.textEn).join("\n"));
      setBulkBn(features.map((f: any) => f.textBn).join("\n"));
    }
  }, [mode, features]);

  const handleBulkParse = () => {
    const parse = (text: string) =>
      text
        .split(/[,\n]/)
        .map((s) => s.trim().replace(/^[\u2713\u2714\u2022\-\*]\s*/, ""))
        .filter(Boolean);

    const itemsEn = parse(bulkEn);
    const itemsBn = parse(bulkBn);

    const maxLength = Math.max(itemsEn.length, itemsBn.length);
    const allPlanIds = (product.plans || []).map((p: any) => p.id);
    const newFeatures = [];

    for (let i = 0; i < maxLength; i++) {
      const textEn = itemsEn[i] || "";
      const textBn = itemsBn[i] || textEn;

      const existing = features[i];
      newFeatures.push({
        id: existing?.id || Date.now().toString() + Math.random().toString(36).substring(7),
        textEn,
        textBn,
        visible: existing?.visible ?? true,
        highlighted: existing?.highlighted ?? false,
        order: i,
        includedInPlanIds: existing?.includedInPlanIds || allPlanIds,
      });
    }

    onChange("features", newFeatures);
    toast.success(`Parsed ${newFeatures.length} features!`);
    setMode("list");
  };

  const addItem = () => {
    const allPlanIds = (product.plans || []).map((p: any) => p.id);
    const newItem = {
      id: Date.now().toString() + Math.random().toString(36).substring(7),
      textEn: "Main Feature",
      textBn: "মূল ফিচার",
      visible: true,
      highlighted: false,
      order: features.length,
      includedInPlanIds: allPlanIds,
    };
    onChange("features", [...features, newItem]);
  };

  const updateItem = (id: string, field: string, val: any) => {
    onChange("features", features.map((f: any) => f.id === id ? { ...f, [field]: val } : f));
  };

  const removeItem = (id: string) => {
    onChange("features", features.filter((f: any) => f.id !== id));
  };

  const togglePlanInFeature = (featureId: string, planId: string) => {
    const feature = features.find((f: any) => f.id === featureId);
    const included = feature?.includedInPlanIds || [];
    const newIncluded = included.includes(planId)
      ? included.filter((id: string) => id !== planId)
      : [...included, planId];
    updateItem(featureId, "includedInPlanIds", newIncluded);
  };

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h4 className="text-info font-black text-xs uppercase tracking-[3px] border-l-4 border-info pl-4">
          Comparison Matrix
        </h4>

        <div className="flex items-center gap-3">
          <div className="bg-white/5 p-1 rounded-xl flex">
            <button
              onClick={() => setMode("list")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                mode === "list"
                  ? "bg-info text-white"
                  : "text-white/50 hover:text-white"
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setMode("textarea")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                mode === "textarea"
                  ? "bg-info text-white"
                  : "text-white/50 hover:text-white"
              }`}
            >
              Bulk Mode
            </button>
          </div>
          {mode === "list" && (
            <button
              onClick={addItem}
              className="bg-white/5 text-white px-6 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 hover:bg-info transition-all"
            >
              <Plus className="w-4 h-4" /> Add Feature Line
            </button>
          )}
        </div>
      </div>

      {mode === "textarea" ? (
        <div className="space-y-6">
          <div className="p-4 bg-info/10 border border-info/20 rounded-2xl">
            <p className="text-info text-sm font-medium">
              <span className="font-bold">Smart Bulk Import:</span> Paste feature lines separated by commas or new lines. Duplicate lines and special symbols will be automatically cleaned!
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[2px] text-text-muted ml-1">
                English Features
              </label>
              <textarea
                value={bulkEn}
                onChange={(e) => setBulkEn(e.target.value)}
                placeholder="Feature One&#10;Feature Two..."
                className="admin-input min-h-[300px] w-full text-white placeholder:text-white/10 bg-white/[0.02] border-white/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[2px] text-text-muted ml-1">
                Bangla Features
              </label>
              <textarea
                value={bulkBn}
                onChange={(e) => setBulkBn(e.target.value)}
                placeholder="ফিচার এক&#10;ফিচার দুই..."
                className="admin-input min-h-[300px] w-full text-white placeholder:text-white/10 bg-white/[0.02] border-white/10"
              />
            </div>
          </div>
          <button
            onClick={handleBulkParse}
            className="w-full bg-info hover:bg-info/80 text-white py-4 rounded-2xl font-black uppercase tracking-widest transition-all"
          >
            Auto Parse & Create Features
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {features.map((item: any) => (
            <div key={item.id} className="p-8 rounded-[32px] bg-white/[0.02] border border-white/5 relative group">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <InputField label="Feature Title (EN)" value={item.textEn} onChange={(v: any) => updateItem(item.id, "textEn", v)} />
                <InputField label="ফিচার টাইটেল (BN)" value={item.textBn} onChange={(v: any) => updateItem(item.id, "textBn", v)} />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-white/5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase text-text-muted tracking-widest mr-2">Status:</span>
                  <button
                    onClick={() => updateItem(item.id, "visible", !item.visible)}
                    className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${item.visible ? "bg-success/10 text-success border-success/20" : "bg-white/5 text-white/20 border-white/10"
                      }`}
                  >
                    {item.visible ? "Visible" : "Hidden"}
                  </button>
                  <button
                    onClick={() => updateItem(item.id, "highlighted", !item.highlighted)}
                    className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${item.highlighted ? "bg-amber-500/10 text-amber-500 border-amber-500/20" : "bg-white/5 text-white/20 border-white/10"
                      }`}
                  >
                    {item.highlighted ? "★ Highlighted" : "Regular"}
                  </button>
                </div>

                <div className="h-4 w-px bg-white/5 mx-2" />

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black uppercase text-text-muted tracking-widest mr-2">Included in:</span>
                  {(product.plans || []).map((plan: any) => {
                    const isIncluded = (item.includedInPlanIds || []).includes(plan.id);
                    return (
                      <button
                        key={plan.id}
                        onClick={() => togglePlanInFeature(item.id, plan.id)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-bold transition-all border ${isIncluded ? "bg-primary text-white border-primary" : "bg-white/5 text-text-muted border-white/10"
                          }`}
                      >
                        {plan.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button onClick={() => removeItem(item.id)} className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all border border-red-500/20 hover:bg-red-500 hover:text-white">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
          {features.length === 0 && (
            <div className="text-center py-10 border-2 border-dashed border-white/10 rounded-[32px]">
              <p className="text-white/40">
                No features yet. Switch to Bulk Mode or click Add Feature Line.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BulletsEditor({ product, onChange }: any) {
  const [mode, setMode] = useState<"textarea" | "list">("list");
  const [bulkEn, setBulkEn] = useState("");
  const [bulkBn, setBulkBn] = useState("");

  const bullets = product.bulletPoints || [];

  useEffect(() => {
    if (mode === "textarea") {
      setBulkEn(bullets.map((b: any) => b.textEn).join("\n"));
      setBulkBn(bullets.map((b: any) => b.textBn).join("\n"));
    }
  }, [mode, bullets]);

  const handleBulkParse = () => {
    const parse = (text: string) =>
      text
        .split(/[,\n]/)
        .map((s) => s.trim().replace(/^[\u2713\u2714\u2022\-\*]\s*/, ""))
        .filter(Boolean);

    const itemsEn = parse(bulkEn);
    const itemsBn = parse(bulkBn);

    const maxLength = Math.max(itemsEn.length, itemsBn.length);
    const newBullets = [];

    for (let i = 0; i < maxLength; i++) {
      const textEn = itemsEn[i] || "";
      const textBn = itemsBn[i] || textEn;

      const existing = bullets[i];
      newBullets.push({
        id: existing?.id || Date.now().toString() + Math.random().toString(36).substring(7),
        textEn,
        textBn,
        visible: existing?.visible ?? true,
        order: i,
        icon: existing?.icon || "Check",
      });
    }

    onChange("bulletPoints", newBullets);
    toast.success(`Parsed ${newBullets.length} bullet points!`);
    setMode("list");
  };

  const addItem = () => {
    const newItem = {
      id: Date.now().toString() + Math.random().toString(36).substring(7),
      textEn: "Feature Point",
      textBn: "ফিচার পয়েন্ট",
      icon: "Check",
      visible: true,
      order: bullets.length,
    };
    onChange("bulletPoints", [...bullets, newItem]);
  };

  const updateItem = (id: string, field: string, val: any) => {
    onChange(
      "bulletPoints",
      bullets.map((b: any) => (b.id === id ? { ...b, [field]: val } : b))
    );
  };

  const removeItem = (id: string) => {
    onChange(
      "bulletPoints",
      bullets.filter((b: any) => b.id !== id)
    );
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = bullets.findIndex((b: any) => b.id === active.id);
      const newIndex = bullets.findIndex((b: any) => b.id === over.id);
      const newArray = arrayMove(bullets, oldIndex, newIndex).map(
        (item: any, index: number) => ({ ...item, order: index })
      );
      onChange("bulletPoints", newArray);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h4 className="text-secondary font-black text-xs uppercase tracking-[3px] border-l-4 border-secondary pl-4">
          Bullet Points
        </h4>

        <div className="flex items-center gap-3">
          <div className="bg-white/5 p-1 rounded-xl flex">
            <button
              onClick={() => setMode("list")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                mode === "list"
                  ? "bg-secondary text-white"
                  : "text-white/50 hover:text-white"
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setMode("textarea")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                mode === "textarea"
                  ? "bg-secondary text-white"
                  : "text-white/50 hover:text-white"
              }`}
            >
              Bulk Mode
            </button>
          </div>
          {mode === "list" && (
            <button
              onClick={addItem}
              className="bg-white/5 text-white px-6 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 hover:bg-secondary transition-all"
            >
              <Plus className="w-4 h-4" /> Add One
            </button>
          )}
        </div>
      </div>

      {mode === "textarea" ? (
        <div className="space-y-6">
          <div className="p-4 bg-secondary/10 border border-secondary/20 rounded-2xl">
            <p className="text-secondary text-sm font-medium">
              <span className="font-bold">Smart Bulk Import:</span> Paste
              points separated by commas or new lines. Duplicate points and
              special symbols will be automatically cleaned!
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[2px] text-text-muted ml-1">
                English Points
              </label>
              <textarea
                value={bulkEn}
                onChange={(e) => setBulkEn(e.target.value)}
                placeholder="Feature One&#10;Feature Two..."
                className="admin-input min-h-[300px] w-full text-white placeholder:text-white/10 bg-white/[0.02] border-white/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[2px] text-text-muted ml-1">
                Bangla Points
              </label>
              <textarea
                value={bulkBn}
                onChange={(e) => setBulkBn(e.target.value)}
                placeholder="ফিচার এক&#10;ফিচার দুই..."
                className="admin-input min-h-[300px] w-full text-white placeholder:text-white/10 bg-white/[0.02] border-white/10"
              />
            </div>
          </div>
          <button
            onClick={handleBulkParse}
            className="w-full bg-secondary hover:bg-secondary/80 text-white py-4 rounded-2xl font-black uppercase tracking-widest transition-all"
          >
            Auto Parse & Create Bullet Points
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={bullets.map((b: any) => b.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-4">
              {bullets.map((item: any) => (
                <SortableBulletItem
                  key={item.id}
                  item={item}
                  updateItem={updateItem}
                  removeItem={removeItem}
                />
              ))}
              {bullets.length === 0 && (
                <div className="text-center py-10 border-2 border-dashed border-white/10 rounded-[32px]">
                  <p className="text-white/40">
                    No bullet points yet. Switch to Bulk Mode or click Add One.
                  </p>
                </div>
              )}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function SortableBulletItem({ item, updateItem, removeItem }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col md:flex-row gap-6 relative group items-center"
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab text-white/20 hover:text-white/50 p-2"
      >
        <GripVertical className="w-5 h-5" />
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <InputField
          label="Point (EN)"
          value={item.textEn}
          onChange={(v: any) => updateItem(item.id, "textEn", v)}
        />
        <InputField
          label="পয়েন্ট (BN)"
          value={item.textBn}
          onChange={(v: any) => updateItem(item.id, "textBn", v)}
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="w-32">
          <InputField
            label="Icon"
            value={item.icon}
            onChange={(v: any) => updateItem(item.id, "icon", v)}
          />
        </div>
        <button
          onClick={() => updateItem(item.id, "visible", !item.visible)}
          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
            item.visible
              ? "bg-success/10 text-success border-success/20"
              : "bg-white/5 text-white/20 border-white/10"
          }`}
        >
          {item.visible ? "Visible" : "Hidden"}
        </button>
        <button
          onClick={() => updateItem(item.id, "highlighted", !item.highlighted)}
          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
            item.highlighted
              ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
              : "bg-white/5 text-white/20 border-white/10"
          }`}
        >
          {item.highlighted ? "★ Highlight" : "Regular"}
        </button>
        <button
          onClick={() => removeItem(item.id)}
          className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all border border-red-500/20 hover:bg-red-500 hover:text-white"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
