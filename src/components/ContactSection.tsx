import { Instagram, MessageCircle } from 'lucide-react';
import { whatsappUrl } from '@/content/site';
import { useSiteSettings } from '@/content/SiteSettingsContext';

interface ContactSectionProps {
  marketingConsent: boolean | null;
}

export default function ContactSection({ marketingConsent }: ContactSectionProps) {
  const { settings } = useSiteSettings();
  return (
    <section
      id="contact"
      className="scroll-mt-20 bg-burgundy-500 px-5 py-16 text-ivory-100 sm:py-20"
    >
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow text-camel-400">04</p>
        <h2 className="mt-2 font-display text-4xl text-ivory-50 sm:text-5xl">
          Restons en{' '}
          <em className="font-display-italic">contact</em>
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-ivory-200">
          {settings.messages.contactIntro}
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <a
            href={whatsappUrl(settings.messages.whatsappDefault, settings.links.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-2xl border border-wine-600 bg-wine-700/60 p-5 transition-colors hover:bg-wine-600"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ivory-50/10 text-ivory-100">
              <MessageCircle className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-medium text-ivory-50">WhatsApp</span>
              <span className="block text-xs text-ivory-200/80">
                Réponse rapide, du lundi au samedi
              </span>
            </span>
          </a>

          <a
            href={settings.links.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-2xl border border-wine-600 bg-wine-700/60 p-5 transition-colors hover:bg-wine-600"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ivory-50/10 text-ivory-100">
              <Instagram className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-medium text-ivory-50">Instagram</span>
              <span className="block text-xs text-ivory-200/80">
                @sykajewelry — coulisses et nouveautés
              </span>
            </span>
          </a>
        </div>

        {marketingConsent === true && (
          <p className="mt-8 rounded-xl border border-camel-500/30 bg-wine-700/40 px-5 py-4 text-sm text-ivory-200">
            {settings.messages.consentThankYou}
          </p>
        )}
      </div>
    </section>
  );
}
