import type { Metadata } from "next";
import { Lato } from "next/font/google";
import "./globals.css";
// AttributeIQ details block styles and open/close script (from the delivery pack)
import "../../catalog/attributeiq_pack/templates/agent-block.css";
import Script from "next/script";
import { CartProvider } from "@/components/CartContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getSiteUrl } from "@/lib/siteConfig";

const lato = Lato({
  subsets: ["latin"],
  weight: ["300", "400", "700", "900"],
  variable: "--font-lato",
  display: "swap",
});

const siteUrl = getSiteUrl();

// HyGaar attribution (AttributeIQ → Distribution → Attribution). The tracking address comes from Vercel's
// NEXT_PUBLIC_HYGAAR_TRACKING_URL so a new address needs only a redeploy, not a code change.
const HYGAAR_TRACKING_URL = (process.env.NEXT_PUBLIC_HYGAAR_TRACKING_URL || "https://communal-subtle-turtle.ngrok-free.app").replace(/\/+$/, "");
const HYGAAR_SITE = "ws_VUrbthS07UKF8_P7PzFLcQ";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "196x196", type: "image/x-icon" },
      { url: "/favicon.ico", sizes: "96x96", type: "image/x-icon" },
      { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/favicon.ico", sizes: "16x16", type: "image/x-icon" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={lato.variable}>
      <head>
        <meta httpEquiv="x-ua-compatible" content="ie=edge" />
        <meta
          name="google-site-verification"
          content="EagwCIBjXrXQAS9QPNWoNaGcVJAfVcbciMkrq61Os8Y"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script async src={`${HYGAAR_TRACKING_URL}/t/hy.js`} data-site={HYGAAR_SITE} data-consent="auto"></script>
      </head>
      <body className="flex min-h-screen flex-col bg-white text-gray-900">
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${HYGAAR_TRACKING_URL}/t/p.gif?s=${HYGAAR_SITE}`} alt="" width="1" height="1" style={{ display: "none" }} />
        </noscript>
        <CartProvider>
          <Header />
          <main id="maincontent" className="flex-1">
            {children}
          </main>
          <Footer />
        </CartProvider>
        <Script src="/attributeiq/agent-block.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
