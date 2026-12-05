import { ArrowUpRight } from 'lucide-react';
import { SECTION_MESSAGES } from '@/content/site';
import { useSiteSettings } from '@/content/SiteSettingsContext';

export default function ExploreSection() {
  const { settings } = useSiteSettings();
  return (
    <section id="explorer" className="scroll-mt-20 bg-ivory-100 px-5 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">03</p>
        <h2 className="mt-2 font-display text-4xl text-burgundy-500 sm:text-5xl">
          {SECTION_MESSAGES.exploreTitleBefore}{' '}
          <em className="font-display-italic">{SECTION_MESSAGES.exploreTitleItalic}</em>
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-softBlack-500">
          {settings.messages.exploreIntro}
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {settings.gamaLines.map((gama) => (
            <article
              key={gama.name}
              className="rounded-2xl border border-stone-400 bg-ivory-50 p-6 shadow-sm transition-shadow duration-300 hover:shadow-md"
            >
              <h3 className="font-display text-2xl tracking-widest2 text-burgundy-500">
                {gama.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-softBlack-500">
                {gama.description}
              </p>
            </article>
          ))}
        </div>

        <a
          href={settings.links.website}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-8 inline-flex items-center gap-2 rounded-lg bg-majorelle-500 px-6 py-3 text-sm uppercase tracking-widest2 text-ivory-50 transition-colors hover:bg-majorelle-600"
        >
          Visiter sykajewelry.com
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden
          />
        </a>
      </div>
    </section>
  );
}
