import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AARU India | Consumer Cognition Studio",
  description:
    "Private AI market intelligence workspace modeling 14.7 Million Indian consumer personas.",
  icons: {
    icon: [
      { url: "/brand-logo.png?v=2", type: "image/png" },
      { url: "/favicon.ico?v=2" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/brand-logo.png?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@300..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#050505] text-[#f5f5f7] antialiased">
        {children}
      </body>
    </html>
  );
}
