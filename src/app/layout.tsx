import type { Metadata } from "next";
import { JetBrains_Mono, Pixelify_Sans } from "next/font/google";
import { ViewTransition } from "react";
import "./globals.css";
import { OceanBackground } from "@/components/ocean-background";
import { NavMagnet } from "@/components/nav-magnet";

// the site's text face: self-hosted by next/font, exposed as --font-mono for globals.css
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

// pixel face for the name in the header, exposed as --font-pixel
const pixelifySans = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--font-pixel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "gurshaan gill - tron @ uwaterloo",
  description:
    "gurshaan gill is a mechatronics engineering student at the university of waterloo building robotics, computer vision, and agentic ai systems.",
  icons: {
    icon: "/favicon.ico?v=1",
  },
  metadataBase: new URL("https://gurshaangill.vercel.app"),
  openGraph: {
    title: "gurshaan gill - tron @ uwaterloo",
    description:
      "mechatronics engineering, physical ai, computer vision, and agents.",
    url: "https://gurshaangill.vercel.app",
    siteName: "gurshaan gill",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className={`${jetbrainsMono.variable} ${pixelifySans.variable}`} suppressHydrationWarning>
      <body>
        <OceanBackground />
        <NavMagnet />
        {/* route changes crossfade the page content (see "page transitions" in globals.css) */}
        <ViewTransition default="page">{children}</ViewTransition>
      </body>
    </html>
  );
}
