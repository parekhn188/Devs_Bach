import type { Metadata } from "next";
import { Bodoni_Moda, Source_Serif_4 } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dev's Bach",
  description: "Photography and hiking weekend on Hawaiʻi Island.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${bodoni.variable} ${sourceSerif.variable}`}>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
