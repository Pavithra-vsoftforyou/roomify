import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { NavbarWithSession } from "@/components/layout/NavbarWithSession";
import { ToastProvider } from "@/components/ui/Toast";
import { siteConfig } from "@/config/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <ToastProvider>
          {/* The navbar reads the session cookie and the URL, so it streams in after the static shell. */}
          <Suspense fallback={<div aria-hidden className="h-16 bg-navy" />}>
            <NavbarWithSession />
          </Suspense>
          <div className="flex-1">{children}</div>
          <Suspense>
            <Footer />
          </Suspense>
        </ToastProvider>
      </body>
    </html>
  );
}
