import type { Metadata } from "next";
import "./globals.css";
import { AsciiBackground } from "@/components/ascii-background";
import { AsciiLoader } from "@/components/ascii-loader";

export const metadata: Metadata = {
  title: "gurshaan gill — mechatronics & physical ai",
  description:
    "gurshaan gill is a mechatronics engineering student at the university of waterloo building robotics, computer vision, and agentic ai systems.",
  icons: {
    icon: "/favicon.ico?v=1",
  },
  metadataBase: new URL("https://gurshaangill.vercel.app"),
  openGraph: {
    title: "gurshaan gill",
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
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <AsciiLoader />
        <noscript><style>{".intro-loader { display: none !important; }"}</style></noscript>
        <AsciiBackground />
        {children}
      </body>
    </html>
  );
}
