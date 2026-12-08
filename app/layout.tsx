import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JINGLE BREW JAM 3 // 2026",
  description: "Sensory decode terminal — Coffee Tasting Lab export to drip recipe.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
