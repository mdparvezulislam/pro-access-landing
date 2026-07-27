"use client";

import {
  Award,
  BadgeCheck,
  Banknote,
  BookOpen,
  Bot,
  Clock,
  Cloud,
  CreditCard,
  Crown,
  Download,
  Gauge,
  Gem,
  Gift,
  Globe,
  GraduationCap,
  Headset,
  Heart,
  Infinity as InfinityIcon,
  Key,
  Layers,
  LifeBuoy,
  Lock,
  MessageCircle,
  Package,
  RefreshCw,
  Rocket,
  Send,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  TrendingUp,
  Unlock,
  Users,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import React from "react";

/**
 * Icon lookup for CMS-authored `icon` fields.
 *
 * `Features.tsx` and `TrustStrip.tsx` previously did `import * as LucideIcons`
 * so an admin could name any icon. That namespace import pulls all 3,904 icon
 * modules into the initial bundle — it was the single largest thing on the
 * page.
 *
 * This registry keeps the CMS contract (the `icon` string is still honoured, no
 * model change) while shipping only these icons. A name outside the registry
 * falls back to `ShieldCheck` rather than crashing or rendering nothing.
 *
 * To support a new icon: import it above and add it to the map. Keep this list
 * curated — every entry is bundle weight on the landing page.
 */
const REGISTRY: Record<string, React.ElementType> = {
  Award,
  BadgeCheck,
  Banknote,
  BookOpen,
  Bot,
  Clock,
  Cloud,
  CreditCard,
  Crown,
  Download,
  Gauge,
  Gem,
  Gift,
  Globe,
  GraduationCap,
  Headset,
  Heart,
  Infinity: InfinityIcon,
  Key,
  Layers,
  LifeBuoy,
  Lock,
  MessageCircle,
  Package,
  RefreshCw,
  Rocket,
  Send,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  TrendingUp,
  Unlock,
  Users,
  Wallet,
  Wrench,
  Zap,
};

export interface CmsIconProps {
  name?: string;
  className?: string;
  fallback?: React.ElementType;
}

export function CmsIcon({
  name,
  className,
  fallback: Fallback = ShieldCheck,
}: CmsIconProps) {
  const Icon = (name && REGISTRY[name]) || Fallback;
  return <Icon aria-hidden="true" className={className} />;
}

export default CmsIcon;
