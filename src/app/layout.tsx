import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-instrument-serif",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://rentcheck-pune.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "RentCheck — Is your Pune rent fair?",
    template: "%s · RentCheck",
  },
  description:
    "RentCheck estimates a fair monthly rent for Pune flats using real, dated rental observations — and tells you whether the asking price is a good deal, fair, or overpriced.",
  applicationName: "RentCheck",
  keywords: [
    "fair rent Pune",
    "average rent Pune",
    "rent calculator Pune",
    "2 BHK rent Baner",
    "is my rent too high",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "RentCheck",
    title: "RentCheck — Is your Pune rent fair?",
    description:
      "Check any Pune flat's asking rent against comparable rental observations. Transparent method, real data, no listings spam.",
  },
  twitter: {
    card: "summary_large_image",
    title: "RentCheck — Is your Pune rent fair?",
    description:
      "Check any Pune flat's asking rent against comparable rental observations.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0e3b2e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body
        className={`${inter.variable} ${instrumentSerif.variable} min-h-dvh flex flex-col antialiased`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-pine focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
