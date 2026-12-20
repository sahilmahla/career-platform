import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Instrument_Serif } from "next/font/google";
import { AudienceProvider } from "@/components/AudienceProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { CommandPalette } from "@/components/CommandPalette";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { RegionProvider } from "@/components/RegionProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { brand } from "@/config/brand";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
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
      className={`${instrumentSerif.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col bg-[#fafaf8] font-sans text-[#111110] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#163a2e] focus:px-3 focus:py-1.5 focus:text-xs focus:font-medium focus:text-white"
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
