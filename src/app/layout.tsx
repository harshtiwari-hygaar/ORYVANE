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
        <script async src="https://toll-diversity-accent-stolen.trycloudflare.com/t/hy.js" data-site="ws_i5hUed7TDPDjpXoza8AW4g" data-consent="auto" data-auto="1"></script>
      </head>
      <body className="flex min-h-screen flex-col bg-white text-gray-900">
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
