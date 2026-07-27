import type { Metadata, Viewport } from "next";

import "./globals.css";
import { getSettings } from "@/app/_data/landing";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import RootProviders from "@/providers/RootProviders";

/**
 * Both font faces are composed into `--font-sans` with Latin face FIRST,
 * so a mixed string resolves Latin from Inter and Bengali from Noto Sans Bengali.
 */
const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://lifetimevipunlimited.com";

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Pro Access VIP Hub — Premium Digital Access, Bangladesh",
    template: "%s · Pro Access VIP Hub",
  },
  description:
    "Premium tools, methods and courses through one VIP membership. Pay by bKash, Nagad or Binance. Bengali and English support on Telegram.",
  keywords: [
    "VIP Access",
    "Bangladesh Premium Tools",
    "Method Hub",
    "Digital Resources",
    "Pro Access Hub",
  ],
  authors: [{ name: "Pro Access Team" }],
  openGraph: {
    title: "Pro Access VIP Hub — Premium Digital Access",
    description:
      "Premium tools, methods and courses through one VIP membership. bKash, Nagad and Binance accepted.",
    url: SITE_URL,
    siteName: "Pro Access VIP Hub",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "Pro Access VIP Hub" },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pro Access VIP Hub",
    description: "Premium tools, methods and courses through one VIP membership.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#020617",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Never block zoom — 200% zoom is a WCAG requirement, not an edge case.
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSettings();

  return (
    <html lang="en" className="dark">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>

        <RootProviders settings={settings}>
          <Header data={settings} />
          {/* pb-* clears the fixed mobile BottomBar, including the iOS safe area. */}
          <main
            id="main"
            className="pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0"
          >
            {children}
          </main>
          <Footer data={settings} />
        </RootProviders>
      </body>
    </html>
  );
}
