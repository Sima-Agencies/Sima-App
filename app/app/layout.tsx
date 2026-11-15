import type { Metadata } from "next";
import "./globals.css";
import "./experience.css";

export const metadata: Metadata = {
  title: "Sima Business Hub — Your business needs a home.",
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
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html:"try{var t=localStorage.getItem('sima-appearance');document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}"}}/></head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
