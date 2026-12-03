import type { Metadata } from "next";
import { Inter, Inter_Tight, IBM_Plex_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import CookieConsent from "@/components/CookieConsent";
import { SignupRefCapture } from "@/components/SignupRefCapture";

// Texte courant
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

// Titres et prix
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});

// Calibres et références
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Opti-Troc",
  description: "Marketplace B2B pour professionnels de l'optique",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${interTight.variable} ${plexMono.variable}`}
    >
      <body className="font-sans">
        {children}
        <SignupRefCapture />
        <CookieConsent />
        <SpeedInsights />
      </body>
    </html>
  );
}
