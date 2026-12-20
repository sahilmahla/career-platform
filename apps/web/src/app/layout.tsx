import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AudienceProvider } from "@/components/AudienceProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { CommandPalette } from "@/components/CommandPalette";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { RegionProvider } from "@/components/RegionProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { brand } from "@/config/brand";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-sans-ui",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono-ui",
  display: "swap",
});

const baseUrl = brand.appUrl.replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: `${brand.name} — Evidence-First Job Board, ATS & HR Shortlisting`,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  keywords: [
    "ATS resume checker",
    "PDF resume analyzer",
    "DOCX resume shortlisting",
    "HR bulk resume screening",
    "direct apply job board",
    "resume builder",
    "interview preparation",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: brand.name,
    title: `${brand.name} — ${brand.tagline}`,
    description: brand.description,
    url: baseUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: `${brand.name} — ${brand.tagline}`,
    description: brand.description,
  },
  robots: { index: true, follow: true },
};

const THEME_BOOT_SCRIPT = `(function(){try{var k=localStorage.getItem('cp_theme');var d=k==='dark'||(k!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col bg-[#f7f9fb] font-sans text-[#0f172a] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#047857] focus:px-3.5 py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <RegionProvider>
            <AudienceProvider>
              <AuthProvider>
                <Navbar />
                <div id="main-content" className="flex-1">{children}</div>
                <Footer />
                <CommandPalette />
              </AuthProvider>
            </AudienceProvider>
          </RegionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
