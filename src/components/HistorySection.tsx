import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SECTION_MESSAGES } from '@/content/site';
import { useSiteSettings } from '@/content/SiteSettingsContext';

interface HistorySectionProps {
  selectedCollection: string | null;
  onSelectCollection: (id: string) => void;
}

export default function HistorySection({
  selectedCollection,
  onSelectCollection,
}: HistorySectionProps) {
  const { settings } = useSiteSettings();
  const [openId, setOpenId] = useState<string | null>(selectedCollection);

  const visibleId = openId ?? selectedCollection;

  return (
    <section id="histoire" className="scroll-mt-20 bg-ivory-100 px-5 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">01</p>
        <h2 className="mt-2 font-display text-4xl text-burgundy-500 sm:text-5xl">
          {SECTION_MESSAGES.historyTitleBefore}{' '}
          <em className="font-display-italic">{SECTION_MESSAGES.historyTitleItalic}</em>
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-softBlack-500">
          {settings.messages.historyIntro}
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {settings.collections.map((collection) => {
            const isOpen = visibleId === collection.id;
            const isSelected = selectedCollection === collection.id;
            return (
              <article
                key={collection.id}
                className={`group overflow-hidden rounded-2xl border bg-ivory-50 text-left shadow-sm transition-all duration-300 hover:shadow-md ${
                  isSelected ? 'border-majorelle-500' : 'border-stone-400'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(collection.id);
                    onSelectCollection(collection.id);
                  }}
                  className="block w-full text-left"
                  aria-expanded={isOpen}
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={collection.image}
                      alt={`Collection ${collection.name}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between px-5 py-4">
                    <div>
                      <h3 className="font-display text-2xl tracking-wide text-burgundy-500">
                        {collection.name}
                      </h3>
                      <p className="font-display-italic text-sm text-wine-500">
                        {collection.meaning}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 text-wine-500 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden
                    />
                  </div>
                </button>
                {isOpen && (
                  <p className="animate-fade-in border-t border-stone-400 px-5 py-4 text-sm leading-relaxed text-softBlack-500">
                    {collection.text}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
