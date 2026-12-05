import { Droplets, Hand, Moon, ShieldCheck, Sparkles } from 'lucide-react';
import { SECTION_MESSAGES } from '@/content/site';
import { useSiteSettings } from '@/content/SiteSettingsContext';

const CARE_ICONS = [Sparkles, Droplets, Moon];

export default function CareSection() {
  const { settings } = useSiteSettings();
  return (
    <section
      id="soins"
      className="scroll-mt-20 bg-stone-300/35 px-5 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">02</p>
        <h2 className="mt-2 font-display text-4xl text-burgundy-500 sm:text-5xl">
          {SECTION_MESSAGES.careTitleBefore}{' '}
          <em className="font-display-italic">{SECTION_MESSAGES.careTitleItalic}</em>
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-softBlack-500">
          {settings.messages.careIntro}
        </p>

        <div className="mt-10 space-y-5">
          {settings.careSections.map((section, index) => {
            const Icon = CARE_ICONS[index % CARE_ICONS.length];
            return (
              <article
                key={section.material}
                className="rounded-2xl border border-stone-400 bg-ivory-50 p-6 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-camel-500/15 text-wine-500">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-display text-xl text-burgundy-500">
                      {section.material}
                    </h3>
                    <p className="font-display-italic text-sm text-wine-500">
                      {section.title}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {section.tips.map((tip) => (
                    <li key={tip} className="flex gap-2.5 text-sm leading-relaxed text-softBlack-500">
                      <Hand className="mt-0.5 h-4 w-4 shrink-0 text-camel-600" aria-hidden />
                      {tip}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <p className="mt-8 flex items-center gap-2 rounded-xl bg-camel-500/15 px-5 py-4 text-sm text-softBlack-600">
          <ShieldCheck className="h-5 w-5 shrink-0 text-wine-500" aria-hidden />
          En cas de doute, écrivez-nous sur WhatsApp : nous vous guidons pas à pas.
        </p>
      </div>
    </section>
  );
}
