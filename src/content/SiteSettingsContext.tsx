import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CARE_SECTIONS,
  COLLECTIONS,
  CONTACTS_LINKS,
  DEFAULT_SITE_SETTINGS,
  GAMA_LINES,
  HERO,
  POPUP_TEXT,
  SECTION_MESSAGES,
  type SiteSettings,
} from '@/content/site';
import { supabase } from '@/lib/supabase';

interface SiteSettingsContextValue {
  settings: SiteSettings;
  loading: boolean;
  error: string | null;
  saveSettings: (settings: SiteSettings) => Promise<void>;
  reload: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readText(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function readCollection(value: unknown, fallback: SiteSettings['collections'][number]) {
  if (!isRecord(value)) return fallback;
  return {
    id: readText(value.id, fallback.id),
    name: readText(value.name, fallback.name),
    meaning: readText(value.meaning, fallback.meaning),
    text: readText(value.text, fallback.text),
    image: readText(value.image, fallback.image),
  };
}

function readCareSection(value: unknown, fallback: SiteSettings['careSections'][number]) {
  if (!isRecord(value)) return fallback;
  const tips = Array.isArray(value.tips)
    ? value.tips.map((tip, index) => readText(tip, fallback.tips[index] ?? '')).filter(Boolean)
    : fallback.tips;
  return {
    material: readText(value.material, fallback.material),
    title: readText(value.title, fallback.title),
    tips,
  };
}

function mergeSiteSettings(payload: unknown): SiteSettings {
  if (!isRecord(payload)) return DEFAULT_SITE_SETTINGS;
  const links = isRecord(payload.links) ? payload.links : {};
  const popup = isRecord(payload.popup) ? payload.popup : {};
  const hero = isRecord(payload.hero) ? payload.hero : {};
  const messages = isRecord(payload.messages) ? payload.messages : {};
  const collections = Array.isArray(payload.collections)
    ? payload.collections.map((item, index) => readCollection(item, DEFAULT_SITE_SETTINGS.collections[index] ?? COLLECTIONS[0])).slice(0, 4)
    : DEFAULT_SITE_SETTINGS.collections;
  const careSections = Array.isArray(payload.careSections)
    ? payload.careSections.map((item, index) => readCareSection(item, DEFAULT_SITE_SETTINGS.careSections[index] ?? CARE_SECTIONS[0])).slice(0, 3)
    : DEFAULT_SITE_SETTINGS.careSections;
  const gamaLines = Array.isArray(payload.gamaLines) && payload.gamaLines.length === 3
    ? payload.gamaLines.map((item, index) => {
        const fallback = DEFAULT_SITE_SETTINGS.gamaLines[index];
        if (!isRecord(item)) return fallback;
        return {
          name: readText(item.name, fallback.name),
          description: readText(item.description, fallback.description),
        };
      })
    : DEFAULT_SITE_SETTINGS.gamaLines;

  return {
    links: {
      whatsappNumber: readText(links.whatsappNumber, DEFAULT_SITE_SETTINGS.links.whatsappNumber),
      instagram: readText(links.instagram, DEFAULT_SITE_SETTINGS.links.instagram),
      website: readText(links.website, DEFAULT_SITE_SETTINGS.links.website),
    },
    popup: {
      titleBefore: readText(popup.titleBefore, DEFAULT_SITE_SETTINGS.popup.titleBefore),
      titleItalic: readText(popup.titleItalic, DEFAULT_SITE_SETTINGS.popup.titleItalic),
      titleAfter: readText(popup.titleAfter, DEFAULT_SITE_SETTINGS.popup.titleAfter),
      paragraph: readText(popup.paragraph, DEFAULT_SITE_SETTINGS.popup.paragraph),
      consentLabel: readText(popup.consentLabel, DEFAULT_SITE_SETTINGS.popup.consentLabel),
      consentHint: readText(popup.consentHint, DEFAULT_SITE_SETTINGS.popup.consentHint),
      submitLabel: readText(popup.submitLabel, DEFAULT_SITE_SETTINGS.popup.submitLabel),
    },
    hero: {
      eyebrow: readText(hero.eyebrow, DEFAULT_SITE_SETTINGS.hero.eyebrow),
      titleBefore: readText(hero.titleBefore, DEFAULT_SITE_SETTINGS.hero.titleBefore),
      titleItalic: readText(hero.titleItalic, DEFAULT_SITE_SETTINGS.hero.titleItalic),
      text: readText(hero.text, DEFAULT_SITE_SETTINGS.hero.text),
      image: readText(hero.image, DEFAULT_SITE_SETTINGS.hero.image),
    },
    collections,
    careSections,
    gamaLines,
    messages: {
      ...DEFAULT_SITE_SETTINGS.messages,
      historyIntro: readText(messages.historyIntro, DEFAULT_SITE_SETTINGS.messages.historyIntro),
      careIntro: readText(messages.careIntro, DEFAULT_SITE_SETTINGS.messages.careIntro),
      exploreIntro: readText(messages.exploreIntro, DEFAULT_SITE_SETTINGS.messages.exploreIntro),
      contactIntro: readText(messages.contactIntro, DEFAULT_SITE_SETTINGS.messages.contactIntro),
      consentThankYou: readText(messages.consentThankYou, DEFAULT_SITE_SETTINGS.messages.consentThankYou),
      whatsappDefault: readText(messages.whatsappDefault, DEFAULT_SITE_SETTINGS.messages.whatsappDefault),
    },
  };
}

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryError } = await supabase
        .from('site_content')
        .select('payload')
        .eq('id', 'default')
        .maybeSingle();
      if (queryError) throw queryError;
      if (data?.payload) setSettings(mergeSiteSettings(data.payload));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le contenu du site.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const saveSettings = useCallback(async (nextSettings: SiteSettings) => {
    const { data, error: saveError } = await supabase
      .from('site_content')
      .update({ payload: nextSettings })
      .eq('id', 'default')
      .select('id')
      .maybeSingle();
    if (saveError) {
      setError(saveError.message);
      throw new Error(saveError.message);
    }
    if (!data) {
      const message = 'Le contenu initial du site est absent. Vérifiez que les migrations Supabase ont bien été appliquées.';
      setError(message);
      throw new Error(message);
    }
    setSettings(mergeSiteSettings(nextSettings));
    setError(null);
  }, []);

  const value = useMemo(
    () => ({ settings, loading, error, saveSettings, reload }),
    [settings, loading, error, saveSettings, reload],
  );
  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings(): SiteSettingsContextValue {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  return context;
}

export function getDefaultSiteSettings(): SiteSettings {
  return {
    links: { ...CONTACTS_LINKS },
    popup: {
      titleBefore: POPUP_TEXT.titleBefore,
      titleItalic: POPUP_TEXT.titleItalic,
      titleAfter: POPUP_TEXT.titleAfter,
      paragraph: POPUP_TEXT.paragraphs[0],
      consentLabel: POPUP_TEXT.consentLabel,
      consentHint: POPUP_TEXT.consentHint,
      submitLabel: POPUP_TEXT.submitLabel,
    },
    hero: { ...HERO },
    collections: COLLECTIONS.map((collection) => ({ ...collection })),
    careSections: CARE_SECTIONS.map((section) => ({ ...section, tips: [...section.tips] })),
    gamaLines: GAMA_LINES.map((line) => ({ ...line })),
    messages: { ...SECTION_MESSAGES },
  };
}
