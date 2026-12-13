import type { Metadata, Viewport } from "next";
import "react-toastify/dist/ReactToastify.css";
import "./globals.css";
import { ToastContainer } from "react-toastify";
import { Providers } from "@/components/providers";

// Icons and social images point at the brand endpoints, which
// redirect to the logo/favicon configured in Site Settings (or
// the bundled fallback), so one settings change updates the
// browser tab, apple touch icon and link previews everywhere.
// The static src/app/favicon.ico file would otherwise win over
// this metadata; next.config.ts redirects /favicon.ico to the
// favicon endpoint, so the configured favicon is what loads.
export const metadata: Metadata = {
  ...(process.env.NEXTAUTH_URL
    ? { metadataBase: new URL(process.env.NEXTAUTH_URL) }
    : {}),
  title: "হাতবদল · HatBodol",
  description:
    "HatBodol — a local marketplace design file for students of Mymensingh.",
  icons: {
    icon: [{ url: "/api/brand/favicon" }],
    shortcut: [{ url: "/api/brand/favicon" }],
    apple: [{ url: "/api/brand/favicon" }],
  },
  openGraph: {
    title: "হাতবদল · HatBodol",
    description:
      "HatBodol — a local marketplace design file for students of Mymensingh.",
    images: [{ url: "/api/brand/logo", alt: "HatBodol" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "হাতবদল · HatBodol",
    description:
      "HatBodol — a local marketplace design file for students of Mymensingh.",
    images: ["/api/brand/logo"],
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
    <html lang="bn" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Providers>
          {children}
          <ToastContainer position="top-right" />
        </Providers>
      </body>
    </html>
  );
}