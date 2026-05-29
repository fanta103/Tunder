import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Thunder 3D — Gadgets d'impression 3D en Tunisie",
  description: "Boutique de gadgets d'impression 3D en Tunisie. Porte-clés flexibles, supports de tasses, clickers, fidgets, décoration et plus. Livraison disponible partout en Tunisie.",
  keywords: ["Thunder 3D", "impression 3D", "Tunisie", "gadgets", "porte-clés", "fidgets", "livraison Tunisie"],
  icons: {
    icon: "https://z-cdn.chatglm.cn/files/2f4b08d8-f9e2-4b32-a92d-5e66a7bfe80a.jpg?auth_key=1880012311-1109abbae46c413cb914025742f3a813-0-c122a24d81ecee3cd947d4bf318101d1",
  },
  openGraph: {
    title: "Thunder 3D — Gadgets d'impression 3D en Tunisie",
    description: "Boutique de gadgets d'impression 3D en Tunisie",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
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
