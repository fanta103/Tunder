import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";
import { OrganizationJsonLd, WebSiteJsonLd, LocalBusinessJsonLd } from "@/components/thunder/json-ld";
import { TrackingScripts } from "@/components/thunder/tracking-scripts";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Impression 3D Tunisie — Porte-clés & Gadgets Personnalisés | Thunder 3D",
    template: "%s | Impression 3D Tunisie — Thunder 3D",
  },
  description: "Impression 3D Tunisie — Thunder 3D, la boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles, décoration 3D, fidgets, supports et produits personnalisés. Livraison rapide partout en Tunisie. Paiement à la livraison.",
  keywords: [
    "impression 3D Tunisie", "Thunder 3D", "porte-clés 3D Tunisie", "gadgets 3D Tunisie",
    "impression 3D Nabeul", "porte-clés flexible Tunisie", "décoration 3D Tunisie",
    "fidget Tunisie", "cadeau original Tunisie", "3D personnalisé Tunisie",
    "achat en ligne Tunisie", "porte-clés personnalisé Tunisie", "objet imprimé 3D Tunisie",
    "clicker Tunisie", "boutique impression 3D Tunisie", "impression 3D pas cher Tunisie",
  ],
  authors: [{ name: "Thunder 3D" }],
  creator: "Thunder 3D",
  publisher: "Thunder 3D",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'fr_TN',
    url: 'https://thunder3d.vercel.app',
    siteName: 'Thunder 3D',
    title: 'Impression 3D Tunisie — Porte-clés & Gadgets Personnalisés | Thunder 3D',
    description: 'Impression 3D Tunisie — Boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles, décoration, fidgets et produits personnalisés. Livraison rapide partout en Tunisie.',
    images: [
      {
        url: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
        width: 1200,
        height: 630,
        alt: 'Thunder 3D — Impression 3D Tunisie',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Impression 3D Tunisie — Porte-clés & Gadgets Personnalisés | Thunder 3D',
    description: 'Impression 3D Tunisie — Boutique N°1 de gadgets imprimés en 3D. Livraison rapide partout en Tunisie.',
    images: ['https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg'],
  },
  alternates: {
    canonical: 'https://thunder3d.vercel.app',
  },
  icons: {
    icon: "https://z-cdn.chatglm.cn/files/2f4b08d8-f9e2-4b32-a92d-5e66a7bfe80a.jpg?auth_key=1880012311-1109abbae46c413cb914025742f3a813-0-c122a24d81ecee3cd947d4bf318101d1",
  },
  metadataBase: new URL('https://thunder3d.vercel.app'),
  verification: {
    google: 'THUNDER3D_GOOGLE_SITE_VERIFICATION', // Replace with your Google Search Console verification code
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <head>
        <OrganizationJsonLd />
        <WebSiteJsonLd />
        <LocalBusinessJsonLd />
        <TrackingScripts />
        <meta name="geo.region" content="TN-16" />
        <meta name="geo.placename" content="Nabeul" />
        <meta name="geo.position" content="36.4513;10.7357" />
        <meta name="ICBM" content="36.4513, 10.7357" />
        <meta name="language" content="French, Arabic" />
        <link rel="alternate" hrefLang="fr" href="https://thunder3d.vercel.app" />
        <link rel="alternate" hrefLang="ar" href="https://thunder3d.vercel.app/?lang=ar" />
      </head>
      <body className={`${inter.variable} antialiased bg-background text-foreground font-sans`}>
        <Providers>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            disableTransitionOnChange={false}
          >
            {children}
            <Toaster position="bottom-center" richColors />
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}
