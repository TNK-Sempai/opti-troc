import type { Metadata } from "next";
import { Inter, Inter_Tight, IBM_Plex_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { SITE_URL, ogImage } from "@/lib/seo";
import { seoCopy } from "@/lib/copy/seo";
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

// Référencement (bloc 14) : adresse de base, modèle de titre, partage par
// défaut (sans image pour l'instant). Vérification Bing facultative.
const bingVerification = process.env.NEXT_PUBLIC_BING_VERIFICATION?.trim()

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: seoCopy.defaultTitle, template: seoCopy.titleTemplate },
  description: seoCopy.defaultDescription,
  applicationName: seoCopy.siteName,
  openGraph: {
    siteName: seoCopy.siteName,
    locale: "fr_BE",
    type: "website",
    images: [ogImage("defaut")],
  },
  twitter: { card: "summary_large_image", images: [ogImage("defaut")] },
  ...(bingVerification ? { verification: { other: { "msvalidate.01": bingVerification } } } : {}),
  // Vérification du domaine dans Meta Business.
  other: { "facebook-domain-verification": "yln3nryky3st368l0vsjo8hbsiiks0" },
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
