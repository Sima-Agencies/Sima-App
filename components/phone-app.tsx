'use client';
import {afterMount} from './after-mount';

import Link from 'next/link';
import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {Download, Check, ArrowUpRight, Smartphone, Share2, MoreVertical, ShieldCheck, RefreshCw, ArrowRight} from 'lucide-react';
import {ThemeControl} from './theme-control';

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
};
type Platform = 'android' | 'iphone' | 'desktop';
type PhoneAppState = {installed: boolean; prompt: InstallPrompt | null; platform: Platform; clearPrompt: () => void};
const PhoneAppContext = createContext<PhoneAppState>({installed: false, prompt: null, platform: 'android', clearPrompt: () => {}});

export function PhoneAppProvider({children}: {children: ReactNode}) {
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [platform, setPlatform] = useState<Platform>('android');
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)');
    const updateInstalled = () => setInstalled(standalone.matches || Boolean((navigator as Navigator & {standalone?: boolean}).standalone));
    const cancelRead=afterMount(()=>{
    updateInstalled();
    const ua = navigator.userAgent;
    setPlatform(/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/i.test(ua) ? 'android' : 'desktop');
    });
    const beforeInstall = (event: Event) => {event.preventDefault(); setPrompt(event as InstallPrompt);};
    const appInstalled = () => {setInstalled(true); setPrompt(null);};
    window.addEventListener('beforeinstallprompt', beforeInstall);
    window.addEventListener('appinstalled', appInstalled);
    standalone.addEventListener('change', updateInstalled);
    const register = () => {
      if ('serviceWorker' in navigator && window.isSecureContext) {
        void navigator.serviceWorker.register('/sw.js', {scope: '/', updateViaCache: 'none'}).catch(() => {
          // The live workspace remains usable if installation support is unavailable.
        });
      }
    };
    if (document.readyState === 'complete') register(); else window.addEventListener('load', register, {once: true});
    return () => {
      cancelRead();
      window.removeEventListener('beforeinstallprompt', beforeInstall);
      window.removeEventListener('appinstalled', appInstalled);
      window.removeEventListener('load', register);
      standalone.removeEventListener('change', updateInstalled);
    };
  }, []);
  return <PhoneAppContext.Provider value={{installed, prompt, platform, clearPrompt: () => setPrompt(null)}}>{children}</PhoneAppContext.Provider>;
}

export function PhoneAppLink() {
  const {installed} = useContext(PhoneAppContext);
  return <a className="phone-app-link" href="/install"><Smartphone size={17}/><span>{installed ? 'Phone app' : 'Install phone app'}</span><ArrowUpRight size={14}/></a>;
}

const steps: Record<Platform, {title: string; text: string}[]> = {
  android: [
    {title: 'Open in Chrome', text: 'Open this page in Chrome on your Android phone. If you came from WhatsApp or another app, choose Open in browser first.'},
    {title: 'Choose Install app', text: 'Tap the install button above when available, or open Chrome’s three-dot menu and choose Add to Home screen, then Install.'},
    {title: 'Make yourself at home', text: 'Open SIMA Hub from your home screen and sign in with your usual account.'},
  ],
  iphone: [
    {title: 'Open in Safari', text: 'Open app.simaagencies.co.za/install in Safari on your iPhone or iPad.'},
    {title: 'Add to Home Screen', text: 'Tap Share, then Add to Home Screen. You may need to scroll through the Share menu to find it.'},
    {title: 'Confirm and open', text: 'Keep Open as Web App enabled if shown, then tap Add. Open SIMA Hub from your home screen and sign in.'},
  ],
  desktop: [
    {title: 'Open on your phone', text: 'Copy the link above and open it in Chrome on Android or Safari on iPhone.'},
    {title: 'Install on your computer', text: 'You can also use the install button above when available, or your browser’s Install app option.'},
    {title: 'Use your existing account', text: 'Sign in as usual. Your saved business workspace stays connected across devices.'},
  ],
};

export function PhoneInstallPage() {
  const {installed, prompt, platform, clearPrompt} = useContext(PhoneAppContext);
  const [selected, setSelected] = useState<Platform | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const current = selected ?? platform;
  async function install() {
    if (!prompt) {document.getElementById('install-steps')?.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}); return;}
    setBusy(true); setMessage('');
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      setMessage(result.outcome === 'accepted' ? 'Installation requested. Follow your browser’s confirmation, then look for SIMA Hub on your home screen.' : 'Installation dismissed. You can try again from your browser menu.');
    } catch {setMessage('Your browser could not open the install prompt. Follow the steps below to add SIMA Hub.');}
    finally {clearPrompt(); setBusy(false);}
  }
  async function copyLink() {
    try {await navigator.clipboard.writeText(new URL('/install', window.location.origin).href); setMessage('Install link copied. Open it on your phone.');}
    catch {setMessage('Copy this address: ' + new URL('/install', window.location.origin).href);}
  }
  return <main className="phone-install-page">
    <header className="phone-install-header"><Link href="/" className="phone-install-brand"><img src="/assets/sima-logo.png" alt="SIMA"/><span>BUSINESS HUB</span></Link><div><Link className="phone-install-back" href="/">Open workspace <ArrowUpRight size={16}/></Link><ThemeControl compact/></div></header>
    <div className="phone-install-content">
      <section className="phone-install-hero" aria-labelledby="phone-install-title">
        <div className="phone-install-copy"><span className="eyebrow">YOUR BUSINESS. WITH YOU.</span><h1 id="phone-install-title">A home for your business.<br/><em>On your phone.</em></h1><p>Your sales, finances, projects and next opportunities, one tap away. Install SIMA Business Hub and keep working with your existing account.</p>
          <div className="phone-install-actions">{installed ? <Link className="btn lime" href="/"><Check size={19}/>Open your workspace <ArrowRight size={18}/></Link> : <button className="btn lime" onClick={install} disabled={busy}><Download size={19}/>{busy ? 'Opening installer…' : prompt ? 'Install SIMA Hub' : 'See phone install steps'}<ArrowRight size={18}/></button>}<button className="btn" onClick={copyLink}><Share2 size={17}/>Copy install link</button></div>
          <p className="phone-install-caption">{installed ? 'SIMA Hub is installed on this device.' : 'Install from your browser. No separate account needed.'}</p>
          <p className="phone-install-status" role="status" aria-live="polite">{message}</p>
        </div>
        <div className="phone-install-preview" aria-label="SIMA Hub home-screen icon"><div className="phone-icon-halo"><img src="/icons/icon-192.png" width="112" height="112" alt="SIMA Hub app icon"/></div><b>SIMA Hub</b><span>Your business needs a home.</span><div className="phone-preview-pill"><span/>Connected to your live workspace</div></div>
      </section>
      <section className="phone-install-guide" id="install-steps" aria-labelledby="phone-install-guide-title"><div className="phone-install-guide-heading"><div><span className="eyebrow">A FEW SIMPLE STEPS</span><h2 id="phone-install-guide-title">Make room for your next move.</h2></div><div className="phone-platform-tabs" role="group" aria-label="Choose your device">{(['android', 'iphone', 'desktop'] as Platform[]).map(item => <button key={item} aria-pressed={current === item} onClick={() => setSelected(item)}>{item === 'android' ? 'Android' : item === 'iphone' ? 'iPhone / iPad' : 'Computer'}</button>)}</div></div>
        <ol className="phone-install-steps">{steps[current].map((step, index) => <li key={step.title}><span className="phone-step-number">0{index + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div>{index === 1 && (current === 'iphone' ? <Share2 size={22} aria-hidden="true"/> : <MoreVertical size={22} aria-hidden="true"/>)}</li>)}</ol>
      </section>
      <section className="phone-install-notes" aria-label="About the phone app"><article><ShieldCheck size={23}/><div><h3>Your workspace stays yours.</h3><p>Sign in with your existing account. Your business permissions and separate demo workspace still apply.</p></div></article><article><RefreshCw size={23}/><div><h3>Always connected to the latest.</h3><p>This is the installable web app. An internet connection is needed to load and save business work. Updates arrive when you open it online.</p></div></article></section>
      <footer className="phone-install-footer"><span>Specificity in Simplicity.</span><Link href="/">Continue in your browser <ArrowUpRight size={15}/></Link></footer>
    </div>
  </main>;
}
