import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sima One — Your brand. Your business. Connected.",
  description: "A connected workspace for your brand, creative materials, customers, quotes, jobs and invoices.",
  icons: {
    icon: "/assets/bird.svg",
    shortcut: "/assets/bird.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
