import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";
import { SmoothScrollProvider } from "@/components/smooth-scroll-provider";
import { OrganizationJsonLd, WebSiteJsonLd, LocalBusinessJsonLd } from "@/components/thunder/json-ld";
import { TrackingScripts } from "@/components/thunder/tracking-scripts";
import { cookies } from 'next/headers';
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Impression 3D Tunisie — Porte-clés & Gadgets Personnalisés | Thunder 3D",
    template: "%s | Thunder 3D",
  },
  description: "Impression 3D Tunisie — Thunder 3D, la boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles, décoration 3D, fidgets, supports et produits personnalisés. Livraison rapide partout en Tunisie. Paiement à la livraison.",
  keywords: [
    "impression 3D Tunisie", "Thunder 3D", "porte-clés flexible Tunisie", "porte-clés 3D personnalisé",
    "décoration impression 3D Tunisie", "fidget toy impression 3D", "figurine anime impression 3D",
    "pièce personnalisée impression 3D", "cadeau original Tunisie", "impression 3D pas cher Tunisie",
    "service impression 3D Tunisie", "prix impression 3D Tunisie", "impression 3D sur mesure",
    "objet imprimé 3D Tunisie", "cadeau personnalisé impression 3D", "impression 3D Nabeul",
    "fidget anti-stress Tunisie", "porte-clés TPU flexible", "figurine manga 3D Tunisie",
    "boutique impression 3D Tunisie", "طباعة ثلاثية الأبعاد تونس",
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
    url: SITE_URL,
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
    canonical: SITE_URL,
    languages: {
      'fr': SITE_URL,
      'ar': `${SITE_URL}/?lang=ar`,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-64.png', sizes: '64x64', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  metadataBase: new URL(SITE_URL),
  verification: {
    google: 'h8nxAh6dWGitV5kPnntVIHZ24VlRrCO9WmVfz63awjw',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const locale = cookieStore.get('lang')?.value || 'fr';
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning className={inter.variable}>
      <head>
        {/* Preconnect to Cloudinary for faster image loading */}
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        {/* Server-side preload for LCP hero image */}
        <link
          rel="preload"
          as="image"
          href="https://res.cloudinary.com/dlphlsof9/image/upload/w_1200,q_auto:good,f_auto,c_fill,g_auto,ar_16:7/v1780361629/thunder3d/carousel/vwnaez8mzfzxdiwfx5iq.png"
          fetchPriority="high"
        />
        <OrganizationJsonLd />
        <WebSiteJsonLd />
        <LocalBusinessJsonLd />
        <TrackingScripts />
        <meta name="geo.region" content="TN-16" />
        <meta name="geo.placename" content="Nabeul" />
        <meta name="geo.position" content="36.4513;10.7357" />
        <meta name="ICBM" content="36.4513, 10.7357" />
        <meta name="language" content="French, Arabic" />
      </head>
      <body className={`${inter.variable} antialiased bg-background text-foreground font-sans`}>
        <Providers>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            disableTransitionOnChange={true}
          >
            <SmoothScrollProvider>
              <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-white focus:text-black focus:px-4 focus:py-2 focus:rounded focus:shadow-lg">
                Skip to content
              </a>
              {children}
              <Toaster position="bottom-center" richColors />
            </SmoothScrollProvider>
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}
