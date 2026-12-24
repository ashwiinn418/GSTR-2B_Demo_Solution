import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ITC Sign-off",
  description: "GSTR-2B review tool",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
