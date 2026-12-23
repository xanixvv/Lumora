
import type { Metadata } from "next";
import {
  Nunito,
  Playfair_Display,
  DM_Sans,
  DM_Mono,
} from "next/font/google";

import "./globals.css";
import ServiceWorkerRegistration from "./components/ServiceWorkerRegistration";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lumora",
  description: "Your personal life tracker",
  manifest: "/manifest.webmanifest",
  applicationName: "Lumora",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Lumora",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${nunito.variable} ${playfair.variable} ${dmSans.variable} ${dmMono.variable}`}
      >
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
