import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sima Business Hub — Your business. Ready to create.",
  description: "Create branded invoices, flyers, business cards and CVs. Organise your assets, plan your work and connect with Sima.",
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
