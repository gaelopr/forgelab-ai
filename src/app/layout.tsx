import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import { AmbientLayer } from "@/components/AmbientLayer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { SyncWatcher } from "@/components/SyncWatcher";

const display = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const bodyFont = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Openlearn — Discover, Learn, Create",
  description:
    "A child-first educational platform where children explore mathematics, discover science, read stories, and create projects.",
};

export const viewport: Viewport = {
  themeColor: "#1b4333",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`h-full ${display.variable} ${bodyFont.variable}`}>
      <body className="h-full antialiased">
        <AmbientLayer />
        <ServiceWorkerRegister />
        <SyncWatcher />
        {children}
      </body>
    </html>
  );
}
