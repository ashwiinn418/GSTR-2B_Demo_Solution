import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// latin-ext carries the ₹ sign. The files are downloaded at build time and self-hosted.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "ITC Sign-off",
  description: "GSTR-2B review tool",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
