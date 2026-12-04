import type { Metadata } from "next";
import localFont from "next/font/local";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { NO_INDEX, SITE_URL, ogImage } from "@/lib/seo";
import { seoCopy } from "@/lib/copy/seo";
import CookieConsent from "@/components/CookieConsent";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { currentLocale } from "@/i18n/server";
import { OG_LOCALES, isIndexedLocale } from "@/lib/i18n/locales";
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

// Métadonnées par défaut ; og:locale suit la langue de la page (fr_BE à la
// racine, comme avant).
export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: seoCopy.defaultTitle, template: seoCopy.titleTemplate },
    description: seoCopy.defaultDescription,
    applicationName: seoCopy.siteName,
    openGraph: {
      siteName: seoCopy.siteName,
      locale: OG_LOCALES[locale],
      type: "website",
      images: [ogImage("defaut")],
    },
    twitter: { card: "summary_large_image", images: [ogImage("defaut")] },
    ...(bingVerification ? { verification: { other: { "msvalidate.01": bingVerification } } } : {}),
    // Langue pas encore publiée (/nl, /en avant traduction) : noindex.
    ...(isIndexedLocale(locale) ? {} : { robots: NO_INDEX }),
    // Vérification du domaine dans Meta Business.
    other: { "facebook-domain-verification": "yln3nryky3st368l0vsjo8hbsiiks0" },
  };
}

// Langue de la page : fr à la racine et dans l'admin, nl ou en sous /nl et
// /en. Seuls les messages communs partent au navigateur (sélecteur de
// langue) : les textes des pages restent rendus côté serveur.
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await currentLocale();
  const messages = await getMessages();
  return (
    <html
      lang={locale}
      className={`${inter.variable} ${interTight.variable} ${plexMono.variable}`}
    >
      <body className="font-sans">
        <NextIntlClientProvider locale={locale} messages={{ locale: messages.locale }}>
          {children}
          <SignupRefCapture />
          <CookieConsent />
        </NextIntlClientProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
