import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist_Mono, Instrument_Serif } from "next/font/google";
import { PwaManager } from "@/components/PwaManager";
import { RouteTransitionLoader } from "@/components/RouteTransitionLoader";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mingle — Verified Campus Dating & Social",
  description:
    "Meet, match, and chat with verified university students on your own campus. Built by students, for students.",
  applicationName: "Mingle",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Mingle",
  },
  icons: {
    icon: "/icons/mingle-icon.svg",
    apple: "/icons/mingle-icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#E84A5F",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FFFBF7] font-sans text-[#1C1520] selection:bg-[#FFE4E8] selection:text-[#B91C3B]">
        <PwaManager />
        <RouteTransitionLoader />
        {children}
      </body>
    </html>
  );
}
