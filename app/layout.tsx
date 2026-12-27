import "../src/index.css";

const siteUrl =
  process.env.NEXT_PUBLIC_BASE_URL ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: "Stream Together",
  description:
    "Watch movies and listen to music from YouTube together. Search or paste a link and stream in sync with friends while you chat.",
  applicationName: "Stream Together",
  authors: [{ name: "Ali Hamza (AliHamza-Coder)" }],
  creator: "Ali Hamza (AliHamza-Coder)",
  publisher: "Ali Hamza (AliHamza-Coder)",
  keywords: [
    "Stream Together",
    "watch movies together",
    "listen to music together",
    "YouTube together",
    "Chat App",
  ],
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
    title: "Stream Together",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "Stream Together",
    description:
      "Watch movies and listen to music from YouTube together. Search or paste a link and stream in sync with friends while you chat.",
    siteName: "Stream Together",
    locale: "en_US",
    type: "website",
    images: ["/stream-together-logo.png"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: "#000000",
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

export default function RootLayout({ children }: any) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-primary text-secondary">
        {children}
        <div id="modal"></div>
      </body>
    </html>
  );
}
