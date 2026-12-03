import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { AuthSessionBridge } from "@/components/AuthSessionBridge";
import { PwaRegistration } from "@/components/PwaRegistration";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: "Pujan & Pioni · Wedding Companion",
  description: "Schedule, travel, and RSVP for Pujan and Pioni's wedding celebration in Sarangpur.",
  applicationName: "Pujan & Pioni Wedding",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Pujan & Pioni",
  },
  openGraph: {
    title: "Pujan & Pioni · Wedding Companion",
    description: "February 4–5, 2027 · BAPS Shri Swaminarayan Mandir, Sarangpur",
    type: "website",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4a2545",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <AuthSessionBridge />
        <PwaRegistration />
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
