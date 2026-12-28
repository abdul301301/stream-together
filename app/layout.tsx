import type { Metadata, Viewport } from "next";
import "../src/index.css";
import { AUTHOR, FAQS, SITE_DESCRIPTION, SITE_NAME } from "../src/helpers/site";
import { getSiteUrl } from "../src/helpers/siteUrl";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Stream Together – Free Group Streaming and Chat with Friends",
    template: "%s | Stream Together",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Ali Hamza (AliHamza-Coder)", url: AUTHOR.github }],
  creator: "Ali Hamza (AliHamza-Coder)",
  publisher: "Ali Hamza (AliHamza-Coder)",
  category: "Entertainment",
  keywords: [
    "Stream Together",
    "free group streaming",
    "group streaming and chat",
    "group watch party",
    "watch YouTube together",
    "listen to music together",
    "stream videos together with friends",
    "online watch party",
    "synchronized video playback",
    "shared queue",
    "group chat",
    "Ali Hamza",
    "AliHamza-Coder",
    "Hamvero",
  ],
  alternates: {
    canonical: "/",
  },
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
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "Stream Together – Free Group Streaming and Chat with Friends",
    description: SITE_DESCRIPTION,
    url: siteUrl,
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/stream-together-logo.png",
        width: 512,
        height: 512,
        alt: "Stream Together logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Stream Together – Free Group Streaming and Chat with Friends",
    description: SITE_DESCRIPTION,
    images: ["/stream-together-logo.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
  ],
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem("theme");
    var isDark =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", isDark);
  } catch (e) {}
})();
`;

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${siteUrl}/#person` },
    },
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: siteUrl,
      description: SITE_DESCRIPTION,
      applicationCategory: "EntertainmentApplication",
      operatingSystem: "Web browser",
      browserRequirements: "Requires JavaScript and an internet connection.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@id": `${siteUrl}/#person` },
    },
    {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: AUTHOR.name,
      alternateName: AUTHOR.handle,
      url: AUTHOR.github,
      jobTitle: "Founder of Hamvero",
      worksFor: {
        "@type": "Organization",
        name: AUTHOR.company,
        url: AUTHOR.companyUrl,
      },
      sameAs: [AUTHOR.github, AUTHOR.companyUrl, AUTHOR.repo],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
};

export default function RootLayout({ children }: any) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      </head>
      <body className="bg-primary text-secondary" suppressHydrationWarning>
        {children}
        <div id="modal"></div>
      </body>
    </html>
  );
}
