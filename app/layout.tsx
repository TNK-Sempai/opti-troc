import type { Metadata } from "next";
import localFont from "next/font/local";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { SITE_URL, ogImage } from "@/lib/seo";
import { seoCopy } from "@/lib/copy/seo";
import CookieConsent from "@/components/CookieConsent";
import { SignupRefCapture } from "@/components/SignupRefCapture";

// Polices servies par le site (app/fonts), sous-ensemble latin de Google
// Fonts : mêmes fichiers qu'avant, sans appel à Google pendant le build (le
// build Turbopack de Vercel échouait sur le chargeur Google de Next.js).
// Polices de secours ajustées sur Arial, comme avant.

// Texte courant (fichier variable : graisses 400, 500 et 600)
const inter = localFont({
  src: [{ path: "./fonts/inter-latin-wght.woff2", weight: "400 600", style: "normal" }],
  variable: "--font-inter",
  display: "swap",
});

// Titres et prix (fichier variable : graisses 600 et 700)
const interTight = localFont({
  src: [{ path: "./fonts/inter-tight-latin-wght.woff2", weight: "600 700", style: "normal" }],
  variable: "--font-inter-tight",
  display: "swap",
});

// Calibres et références
const plexMono = localFont({
  src: [
    { path: "./fonts/ibm-plex-mono-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ibm-plex-mono-latin-500.woff2", weight: "500", style: "normal" },
  ],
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
