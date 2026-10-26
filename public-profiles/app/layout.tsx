import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata={title:'Sima Business Profiles',description:'Discover business services, selected work and customer feedback. Published by business owners through Sima Business Hub.'};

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
