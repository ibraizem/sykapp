import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';
import WelcomePopup from '@/components/WelcomePopup';
import SykaLogo, { SykaMonogram } from '@/components/SykaLogo';
import HistorySection from '@/components/HistorySection';
import CareSection from '@/components/CareSection';
import ExploreSection from '@/components/ExploreSection';
import ContactSection from '@/components/ContactSection';
import { whatsappUrl } from '@/content/site';
import { useSiteSettings } from '@/content/SiteSettingsContext';
import { recordQrScan } from '@/lib/supabase';

let qrVisitRequest: Promise<void> | null = null;

const NAV_ITEMS = [
  { href: '#histoire', label: 'Votre bijou' },
  { href: '#soins', label: 'Prendre soin' },
  { href: '#explorer', label: 'Explorer' },
  { href: '#contact', label: 'Contact' },
];

const POPUP_SEEN_KEY = 'syka-popup-seen';

type VisitorInfo = { firstName: string | null; marketingConsent: boolean } | null;

export default function App() {
  const { settings } = useSiteSettings();
  const [showPopup, setShowPopup] = useState(false);
  const [visitor, setVisitor] = useState<VisitorInfo>(null);
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);

  useEffect(() => {
    qrVisitRequest ??= recordQrScan().catch((error: unknown) => {
      console.error('Unable to record QR campaign visit.', error);
    });
    void qrVisitRequest;
  }, []);

  useEffect(() => {
    if (window.localStorage.getItem(POPUP_SEEN_KEY) === '1') return;
    const timer = window.setTimeout(() => setShowPopup(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  function handlePopupComplete(info: { firstName: string | null; marketingConsent: boolean }) {
    window.localStorage.setItem(POPUP_SEEN_KEY, '1');
    setVisitor(info);
    setShowPopup(false);
  }

  function handleSelectCollection(id: string) {
    setSelectedCollection((current) => (current === id ? current : id));
  }

  const selected = settings.collections.find((c) => c.id === selectedCollection) ?? null;

  return (
    <div className="min-h-screen bg-ivory-100">
      {showPopup && <WelcomePopup onComplete={handlePopupComplete} />}

      <header className="sticky top-0 z-40 border-b border-stone-400/70 bg-ivory-100/90 backdrop-blur">
        <div className="flex w-full items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" aria-label="SYKA — retour en haut" className="shrink-0 text-burgundy-500">
            <SykaLogo className="h-10" />
          </a>
          <nav aria-label="Navigation principale" className="hidden shrink-0 gap-8 sm:flex xl:gap-10">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap text-xs uppercase tracking-widest2 text-softBlack-500 transition-colors hover:text-majorelle-600"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2 xl:gap-3">
            <a
              href="/compte"
              aria-label="Mon compte client"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-burgundy-500 text-burgundy-500 transition-colors hover:bg-burgundy-500 hover:text-ivory-50 sm:h-auto sm:w-auto sm:gap-2 sm:px-3 sm:py-2"
            >
              <UserRound className="h-4 w-4" aria-hidden />
              <span className="hidden whitespace-nowrap text-[10px] uppercase tracking-widest sm:inline sm:text-xs">
                Mon compte
              </span>
            </a>
            <a
              href="/admin"
              className="whitespace-nowrap rounded-full border border-burgundy-500 px-3 py-2 text-[10px] uppercase tracking-widest text-burgundy-500 transition-colors hover:bg-burgundy-500 hover:text-ivory-50 sm:px-4 sm:text-xs"
            >
              Espace administrateur
            </a>
            <a
              href={whatsappUrl(settings.messages.whatsappDefault, settings.links.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap rounded-full bg-majorelle-500 px-3 py-2 text-[10px] uppercase tracking-widest2 text-ivory-50 transition-colors hover:bg-majorelle-600 sm:px-4 sm:text-xs"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="relative">
          <div className="relative h-[62vh] min-h-[380px] overflow-hidden sm:h-[70vh]">
            <img
              src={settings.hero.image}
              alt="Bijou SYKA posé sur le sable, lumière naturelle"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ivory-100 via-ivory-100/30 to-transparent" />
          </div>

          <div className="mx-auto -mt-24 max-w-3xl px-5 pb-16 text-center sm:-mt-32">
            {visitor?.firstName && (
              <p className="animate-fade-up text-xs uppercase tracking-widest2 text-wine-500">
                Bonjour, {visitor.firstName}
              </p>
            )}
            <h1 className="animate-fade-up mt-3 font-display text-5xl leading-tight text-burgundy-500 sm:text-6xl">
              {settings.hero.titleBefore}
              <br />
              <em className="font-display-italic">{settings.hero.titleItalic}</em>
            </h1>
            <p className="animate-fade-up mx-auto mt-6 max-w-xl text-sm leading-relaxed text-softBlack-500 sm:text-base">
              {settings.hero.text}
            </p>
            <p className="animate-fade-up mt-6 flex items-center justify-center gap-3 text-softBlack-500">
              <SykaMonogram className="h-9 w-9" />
            </p>
          </div>
        </section>

        <HistorySection
          selectedCollection={selectedCollection}
          onSelectCollection={handleSelectCollection}
        />
        <CareSection />
        <ExploreSection />
        <ContactSection marketingConsent={visitor?.marketingConsent ?? null} />
      </main>

      <footer className="border-t border-wine-700 bg-burgundy-500 px-5 py-10 text-center">
        <p className="text-ivory-200">
          <SykaLogo className="mx-auto h-8" variant="light" />
        </p>
        <nav aria-label="Liens de bas de page" className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[11px] uppercase tracking-widest2 text-ivory-200/70 transition-colors hover:text-ivory-50"
            >
              {item.label}
            </a>
          ))}
        </nav>
        {selected && (
          <p className="mt-6 text-xs text-ivory-200/60">
            Votre pièce : <span className="font-display-italic text-camel-400">{selected.name}</span> — {selected.meaning}
          </p>
        )}
        <p className="mt-6 text-[11px] text-ivory-200/50">
          © {new Date().getFullYear()} SYKA Jewelry — sykajewelry.com
        </p>
        <a
          href="/admin"
          className="mt-4 inline-block text-[11px] text-ivory-200/50 underline-offset-4 transition-colors hover:text-ivory-50 hover:underline"
        >
          Espace administrateur
        </a>
      </footer>

      <nav
        aria-label="Navigation mobile"
        className="sticky bottom-0 z-40 border-t border-stone-400/70 bg-ivory-100/95 backdrop-blur sm:hidden"
      >
        <div className="flex items-stretch justify-between px-2 py-2.5">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="flex-1 rounded-lg px-1 py-1.5 text-center text-[10px] uppercase tracking-wider text-softBlack-500 transition-colors hover:text-majorelle-600"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}
