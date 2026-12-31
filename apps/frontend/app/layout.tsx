import type { Metadata, Viewport } from "next";
import { Anton, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import { Toaster } from "sonner";
import { PROBLEM_HREF } from "@/lib/constants";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://pubgolf.me"),
  title: {
    default: "Pub Golf — Free Score Tracker for Your Pub Crawl",
    template: "%s | Pub Golf",
  },
  description:
    "Free pub golf score tracker. Host a round, share the game code, and track every sip on a live leaderboard across nine holes. No sign-up, nothing to download.",
  keywords: [
    "pub golf",
    "bar golf",
    "drinking game",
    "pub crawl",
    "bar crawl",
    "pub golf app",
    "pub golf scorecard",
    "pub golf score tracker",
    "pub golf rules",
  ],
  authors: [{ name: "Ben Suskins" }],
  openGraph: {
    title: "Pub Golf — Free Score Tracker for Your Pub Crawl",
    description:
      "Host a round, share the game code, and track every sip on a live leaderboard. 9 Holes. 9 Drinks. 1 Champion.",
    url: "https://pubgolf.me",
    siteName: "Pub Golf",
    type: "website",
    locale: "en_GB",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pub Golf — Free Score Tracker for Your Pub Crawl",
    description:
      "Host a round, share the game code, and track every sip on a live leaderboard. 9 Holes. 9 Drinks. 1 Champion.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Pub Golf",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0d1410",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${anton.variable} ${spaceGrotesk.variable} antialiased min-h-screen flex flex-col`}
      >
        <div className="flex-1">{children}</div>
        <footer className="site-footer">
          <nav aria-label="About Pub Golf">
            <a href={PROBLEM_HREF} target="_blank" rel="noopener noreferrer">
              Report a problem
            </a>
            <Link href="/terms">Terms &amp; Conditions</Link>
            <Link href="/privacy">Privacy Policy</Link>
          </nav>
          <p>© 2026 Ben Suskins · Pub Golf</p>
        </footer>
        <Toaster />
      </body>
    </html>
  );
}
