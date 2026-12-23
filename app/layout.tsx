
import type { Metadata } from "next";
import "./globals.css";
import ServiceWorkerRegistration from "./components/ServiceWorkerRegistration";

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
      <body>
        <ServiceWorkerRegistration/>
        {children}</body>
    </html>
  );
}
