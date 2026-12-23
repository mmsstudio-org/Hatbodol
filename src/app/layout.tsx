import type { Metadata, Viewport } from "next";
import "react-toastify/dist/ReactToastify.css";
import "./globals.css";
import { ToastContainer } from "react-toastify";
import { Providers } from "@/components/providers";
import LoginTotpGate from "@/components/auth/LoginTotpGate";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  envBaseUrl,
  jsonLdScript,
  siteJsonLd,
} from "@/lib/seo";

// Icons and social images point at the brand endpoints, which
// redirect to the logo/favicon configured in Site Settings (or
// the bundled fallback), so one settings change updates the
// browser tab, apple touch icon and link previews everywhere.
// The static src/app/favicon.ico file would otherwise win over
// this metadata; next.config.ts redirects /favicon.ico to the
// favicon endpoint, so the configured favicon is what loads.
//
// Layout metadata is static, so the canonical base here comes
// from the environment only (NEXTAUTH_URL, then
// NEXT_PUBLIC_SITE_URL). Reading Site Settings in the root layout
// would put a database read in front of every page and fight
// cacheComponents. The dynamic text routes (robots.txt,
// sitemap.xml, llms.txt) resolve the fuller order, including the
// TECHNICAL site_public_url setting. No alternates.canonical or
// openGraph.url is set here on purpose: both would be inherited
// by every child page and point them all at the home page.
// Pages that need a canonical (listing detail) set their own.
const baseUrl = envBaseUrl();

export const metadata: Metadata = {
  ...(baseUrl ? { metadataBase: new URL(baseUrl) } : {}),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: "MMS Studio",
  publisher: SITE_NAME,
  keywords: [
    "HatBadal",
    "হাতবদল",
    "used books",
    "পুরনো বই",
    "Bangladesh",
    "বাংলাদেশ",
    "tutor",
    "টিউটর",
    "student marketplace",
    "book exchange",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    // Square 512x512 PNG from the brand endpoint; Google Search
    // ignores non-square favicons.
    icon: [{ url: "/api/brand/favicon", type: "image/png", sizes: "512x512" }],
    shortcut: [{ url: "/api/brand/favicon", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/api/brand/favicon", type: "image/png", sizes: "512x512" }],
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "bn_BD",
    alternateLocale: ["en_US"],
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  // Search Console ownership meta tag (optional). Set the value
  // from Search Console > Settings > Ownership > HTML tag.
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  other: {
    "google-adsense-account": "ca-pub-7318727498426962",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1f5a44",
};

const themeScript = `(function(){try{var t=localStorage.getItem('hb-theme');if(t==='dark'||t==='gray'||t==='light'){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7318727498426962"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(siteJsonLd(baseUrl)),
          }}
        />
        <Providers>
          <LoginTotpGate />
          {children}
          <ToastContainer position="bottom-right" />
        </Providers>
      </body>
    </html>
  );
}
