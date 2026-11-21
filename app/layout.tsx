import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  src: "./fonts/Inter-latin.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const newsreader = localFont({
  src: [
    { path: "./fonts/Newsreader-latin.woff2", weight: "200 800", style: "normal" },
    { path: "./fonts/Newsreader-latin-italic.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.freshersorbit.com"),
  title: "FreshersOrbit — Curated IT jobs and internships for Indian freshers",
  description:
    "Independent directory for early-career IT jobs and internships in India, linking candidates to official employer application portals.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "FreshersOrbit",
    title: "FreshersOrbit — Curated IT jobs and internships for Indian freshers",
    description:
      "Independent directory for early-career IT jobs and internships in India, linking candidates to official employer application portals.",
    url: "https://www.freshersorbit.com/",
  },
  twitter: {
    card: "summary",
    title: "FreshersOrbit — Curated IT jobs and internships for Indian freshers",
    description:
      "Independent directory for early-career IT jobs and internships in India, linking candidates to official employer application portals.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col overflow-x-clip bg-ivory font-sans text-charcoal">
        {children}
      </body>
    </html>
  );
}
