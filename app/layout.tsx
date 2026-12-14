import type { Metadata, Viewport } from "next";
import {PhoneAppProvider} from '../components/phone-app';
import "./globals.css";
import "./experience.css";
import "./phone-app.css";
import "./workspace-focus.css";
import "./home-shortcuts.css";
import "./studio.css";
import "./sales-studio.css";
import "./graphic-studio.css";
import "./job-handover.css";
import "./base44-port.css";
import "./base44-home.css";
import "./booking.css";
import "./mobile-fixes.css";
import "./voice-tasks.css";
import "./new-look.css";
import "./mobile-refinement.css";
import "./smart-inbox.css";

export const metadata: Metadata = {
  title: "Sima Business Hub — Your business needs a home.",
  description: "Create branded invoices, flyers, business cards and CVs. Organise your assets, plan your work and connect with Sima.",
  manifest: '/manifest.webmanifest',
  applicationName: 'SIMA Business Hub',
  appleWebApp: {capable: true, title: 'SIMA Hub', statusBarStyle: 'default'},
  icons: {
    icon: "/assets/bird.svg",
    shortcut: "/assets/bird.svg",
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {width: 'device-width', initialScale: 1, themeColor: '#513b68'};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html:"try{var t=localStorage.getItem('sima-appearance');document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}"}}/></head>
      <body className="antialiased"><PhoneAppProvider>{children}</PhoneAppProvider></body>
    </html>
  );
}
import './document-scanner.css';
