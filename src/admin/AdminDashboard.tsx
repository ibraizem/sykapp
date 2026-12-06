import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ArrowUpRight,
  Check,
  Download,
  FileText,
  Image,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useSiteSettings } from '@/content/SiteSettingsContext';
import type { SiteSettings } from '@/content/site';
import { supabase } from '@/lib/supabase';
import SykaLogo from '@/components/SykaLogo';

interface AdminDashboardProps {
  session: Session;
}

interface Contact {
  id: string;
  first_name: string;
  email: string;
  phone: string | null;
  marketing_consent: boolean;
  source: string;
  popup_text_version: string;
  created_at: string;
}

const CONTACT_PAGE_SIZE = 50;
const EDITOR_SECTIONS = [
  { id: 'editor-links', label: 'Liens' },
  { id: 'editor-home', label: 'Accueil' },
  { id: 'editor-popup', label: 'Pop-up' },
  { id: 'editor-collections', label: 'Collections' },
  { id: 'editor-care', label: 'Entretien' },
  { id: 'editor-messages', label: 'Textes' },
];

function Field({
  label,
  value,
  onChange,
  multiline = false,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  type?: string;
}) {
  const className = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-softBlack-600 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/20';
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-softBlack-500">{label}</span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={3}
          className={className}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={className}
        />
      )}
    </label>
  );
}

function escapeCsv(value: string | boolean | null): string {
  let text = value === null ? '' : String(value);
  if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadContactsCsv(contacts: Contact[]) {
  const columns: Array<keyof Contact> = [
    'id',
    'first_name',
    'email',
    'phone',
    'marketing_consent',
    'source',
    'popup_text_version',
    'created_at',
  ];
  const rows = [
    columns.map(escapeCsv).join(','),
    ...contacts.map((contact) => columns.map((column) => escapeCsv(contact[column])).join(',')),
  ];
  const blob = new Blob([`\uFEFF${rows.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `contacts-syka-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminDashboard({ session }: AdminDashboardProps) {
  const { settings, loading: settingsLoading, error: settingsError, saveSettings, reload } = useSiteSettings();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [activeTab, setActiveTab] = useState<'content' | 'contacts'>('content');
  const [emailSearch, setEmailSearch] = useState('');
  const [consentFilter, setConsentFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [contentMessage, setContentMessage] = useState('');
  const [signOutError, setSignOutError] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState('');
  const [contactCount, setContactCount] = useState<number | null>(null);
  const [totalContactCount, setTotalContactCount] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const hasUnsavedChanges = JSON.stringify(draft) !== JSON.stringify(settings);

  useEffect(() => setDraft(settings), [settings]);

  const loadContacts = useCallback(async (from = 0, append = false) => {
    setContactsLoading(true);
    setContactsError('');
    try {
      let request = supabase
        .from('contacts')
        .select('id, first_name, email, phone, marketing_consent, source, popup_text_version, created_at', { count: 'exact' });
      if (emailSearch.trim()) request = request.ilike('email', `%${emailSearch.trim()}%`);
      if (consentFilter !== 'all') request = request.eq('marketing_consent', consentFilter === 'yes');
      const { data, error, count } = await request
        .order('created_at', { ascending: false })
        .range(from, from + CONTACT_PAGE_SIZE - 1);
      if (error) throw error;
      const rows = (data ?? []) as Contact[];
      setContacts((current) => append ? [...current, ...rows] : rows);
      setContactCount(count);
      if (!emailSearch.trim() && consentFilter === 'all') setTotalContactCount(count);
    } catch (error) {
      setContactsError(error instanceof Error ? error.message : 'Impossible de charger les contacts.');
    } finally {
      setContactsLoading(false);
    }
  }, [consentFilter, emailSearch]);

  useEffect(() => {
    if (activeTab !== 'contacts') return;
    const timer = window.setTimeout(() => void loadContacts(), 250);
    return () => window.clearTimeout(timer);
  }, [activeTab, loadContacts]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { count, error } = await supabase
          .from('contacts')
          .select('id', { count: 'exact', head: true });
        if (!active) return;
        if (error) {
          setContactsError(error.message);
          return;
        }
        setContactCount(count);
        setTotalContactCount(count);
      } catch (error) {
        if (active) setContactsError(error instanceof Error ? error.message : 'Impossible de compter les contacts.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeLeave);
    return () => window.removeEventListener('beforeunload', warnBeforeLeave);
  }, [hasUnsavedChanges]);

  function updateLink(field: keyof SiteSettings['links'], value: string) {
    setDraft((current) => ({ ...current, links: { ...current.links, [field]: value } }));
  }

  function updatePopup(field: keyof SiteSettings['popup'], value: string) {
    setDraft((current) => ({ ...current, popup: { ...current.popup, [field]: value } }));
  }

  function updateHero(field: keyof SiteSettings['hero'], value: string) {
    setDraft((current) => ({ ...current, hero: { ...current.hero, [field]: value } }));
  }

  function updateCollection(index: number, field: keyof SiteSettings['collections'][number], value: string) {
    setDraft((current) => ({
      ...current,
      collections: current.collections.map((item, itemIndex) => (
        itemIndex === index ? { ...item, [field]: value } : item
      )),
    }));
  }

  function updateCareSection(index: number, field: 'material' | 'title' | 'tips', value: string) {
    setDraft((current) => ({
      ...current,
      careSections: current.careSections.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        if (field === 'tips') return { ...item, tips: value.split('\n').filter((tip) => tip.trim() !== '') };
        if (field === 'material') return { ...item, material: value };
        return { ...item, title: value };
      }),
    }));
  }

  function updateGamaLine(index: number, field: 'name' | 'description', value: string) {
    setDraft((current) => ({
      ...current,
      gamaLines: current.gamaLines.map((item, itemIndex) => (
        itemIndex === index ? { ...item, [field]: value } : item
      )),
    }));
  }

  function updateMessage(field: keyof SiteSettings['messages'], value: string) {
    setDraft((current) => ({ ...current, messages: { ...current.messages, [field]: value } }));
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setContentMessage('');
    try {
      await saveSettings(draft);
      setContentMessage('Modifications enregistrées.');
    } catch (error) {
      setContentMessage(error instanceof Error ? error.message : 'Impossible d’enregistrer les modifications.');
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>, onUploaded: (url: string) => void) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setContentMessage('Format refusé. Choisissez une image JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setContentMessage('L’image ne doit pas dépasser 5 Mo.');
      return;
    }

    setUploading(true);
    setContentMessage('');
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${crypto.randomUUID()}-${safeName}`;
      const { error } = await supabase.storage.from('site-media').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (error) throw error;
      onUploaded(supabase.storage.from('site-media').getPublicUrl(path).data.publicUrl);
      setContentMessage('Image téléversée. Enregistrez ensuite les modifications pour publier son adresse.');
    } catch (error) {
      setContentMessage(error instanceof Error ? error.message : 'Impossible de téléverser cette image.');
    } finally {
      setUploading(false);
    }
  }

  async function exportContacts() {
    setExporting(true);
    setContactsError('');
    try {
      const allContacts: Contact[] = [];
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from('contacts')
          .select('id, first_name, email, phone, marketing_consent, source, popup_text_version, created_at')
          .order('created_at', { ascending: false })
          .range(from, from + 999);
        if (error) throw error;
        const rows = (data ?? []) as Contact[];
        allContacts.push(...rows);
        if (rows.length === 0) break;
        from += rows.length;
      }
      downloadContactsCsv(allContacts);
    } catch (error) {
      setContactsError(error instanceof Error ? error.message : 'Impossible d’exporter les contacts.');
    } finally {
      setExporting(false);
    }
  }

  async function handleSignOut() {
    setSignOutError('');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Impossible de fermer la session.');
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f5f1]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-burgundy-500 text-ivory-50 shadow-lg shadow-burgundy-500/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <a href="/" aria-label="SYKA — revenir au site" className="flex items-center gap-4">
            <SykaLogo className="h-7" />
            <span className="hidden h-7 border-l border-ivory-50/20 sm:block" />
            <span className="hidden text-xs uppercase tracking-widest text-ivory-200 sm:block">Administration</span>
          </a>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-ivory-50/15 bg-ivory-50/5 px-3 py-2 text-[11px] text-ivory-200 md:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-camel-400" aria-hidden />
              Session sécurisée
            </span>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-ivory-200 transition-colors hover:bg-ivory-50/10 hover:text-white sm:flex"
            >
              Voir le site
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </a>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex items-center gap-2 rounded-lg border border-ivory-50/20 px-3 py-2 text-xs transition-colors hover:bg-ivory-50/10"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Se déconnecter</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {signOutError && <p role="alert" className="mb-5 rounded-xl border border-wine-500/15 bg-wine-500/5 p-4 text-sm text-wine-600">{signOutError}</p>}
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-wine-500">Espace de gestion</p>
            <h1 className="mt-2 font-display text-3xl text-burgundy-500 sm:text-4xl">
              Bonjour{session.user.email ? `, ${session.user.email.split('@')[0]}` : ''}
            </h1>
            <p className="mt-2 text-sm text-softBlack-400">Gérez le contenu de votre site et suivez vos contacts.</p>
          </div>
          <p className="hidden items-center gap-2 text-xs text-softBlack-400 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Connecté en tant que {session.user.email}
          </p>
        </div>

        <div className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <article className="flex items-center gap-4 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-majorelle-500/10 text-majorelle-600">
              <Users className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-softBlack-400">Contacts collectés</p>
              <p className="mt-1 text-xl font-medium text-burgundy-500">{totalContactCount ?? '—'}</p>
            </div>
            <Mail className="ml-auto h-4 w-4 text-stone-500" aria-hidden />
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-camel-400/20 text-wine-500">
              <Image className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-softBlack-400">Collections en ligne</p>
              <p className="mt-1 text-xl font-medium text-burgundy-500">{settings.collections.length}</p>
            </div>
            <span className="ml-auto text-[10px] uppercase tracking-wider text-softBlack-400">Visuels & textes</span>
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:col-span-2 xl:col-span-1">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${hasUnsavedChanges ? 'bg-amber-100 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
              {hasUnsavedChanges ? <FileText className="h-5 w-5" aria-hidden /> : <Check className="h-5 w-5" aria-hidden />}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-softBlack-400">État du contenu</p>
              <p className="mt-1 text-sm font-medium text-burgundy-500">
                {settingsLoading ? 'Chargement…' : hasUnsavedChanges ? 'Modifications à enregistrer' : 'Tout est à jour'}
              </p>
            </div>
            <Sparkles className="ml-auto h-4 w-4 text-camel-500" aria-hidden />
          </article>
        </div>

        <nav className="mb-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl border border-stone-300/70 bg-white p-1.5 shadow-sm" role="tablist" aria-label="Sections d’administration">
          <button
            type="button"
            role="tab"
            onClick={() => setActiveTab('content')}
            aria-selected={activeTab === 'content'}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm transition-colors ${activeTab === 'content' ? 'bg-burgundy-500 text-white shadow-sm' : 'text-softBlack-500 hover:bg-ivory-100'}`}
          >
            <FileText className="h-4 w-4" aria-hidden />
            Contenu du site
          </button>
          <button
            type="button"
            role="tab"
            onClick={() => setActiveTab('contacts')}
            aria-selected={activeTab === 'contacts'}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm transition-colors ${activeTab === 'contacts' ? 'bg-burgundy-500 text-white shadow-sm' : 'text-softBlack-500 hover:bg-ivory-100'}`}
          >
            <Users className="h-4 w-4" aria-hidden />
            Contacts
          </button>
        </nav>

        {activeTab === 'content' ? (
          <form onSubmit={handleSave} role="tabpanel" className="space-y-5">
            <nav className="sticky top-[65px] z-20 -mx-1 mb-5 flex gap-1 overflow-x-auto rounded-xl border border-stone-300/70 bg-[#f7f5f1]/95 p-1.5 backdrop-blur sm:top-[73px]" aria-label="Accès rapide au contenu">
              {EDITOR_SECTIONS.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="shrink-0 rounded-lg px-3 py-2 text-xs text-softBlack-500 transition-colors hover:bg-white hover:text-burgundy-500"
                >
                  {section.label}
                </a>
              ))}
            </nav>
            {settingsError && (
              <div role="alert" className="flex items-center justify-between rounded-lg bg-wine-500/10 px-4 py-3 text-sm text-wine-600">
                <span>Erreur de chargement : {settingsError}</span>
                <button type="button" onClick={() => void reload()} className="underline">Recharger</button>
              </div>
            )}
            <section id="editor-links" className="scroll-mt-36 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-display text-xl text-burgundy-500">Liens et coordonnées</h2>
              <p className="mt-1 text-xs text-softBlack-400">Les liens utilisés dans les boutons de contact du site.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Numéro WhatsApp (format international)" value={draft.links.whatsappNumber} onChange={(value) => updateLink('whatsappNumber', value)} />
                <Field label="Instagram" value={draft.links.instagram} onChange={(value) => updateLink('instagram', value)} />
                <Field label="Site web" value={draft.links.website} onChange={(value) => updateLink('website', value)} />
              </div>
            </section>

            <section id="editor-home" className="scroll-mt-36 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-display text-xl text-burgundy-500">Page d’accueil</h2>
              <p className="mt-1 text-xs text-softBlack-400">Le texte et le visuel principal présentés aux visiteurs.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Titre — première partie" value={draft.hero.titleBefore} onChange={(value) => updateHero('titleBefore', value)} />
                <Field label="Titre — partie en italique" value={draft.hero.titleItalic} onChange={(value) => updateHero('titleItalic', value)} />
                <Field label="Texte d’introduction" value={draft.hero.text} onChange={(value) => updateHero('text', value)} multiline />
                <Field label="Adresse de l’image principale" value={draft.hero.image} onChange={(value) => updateHero('image', value)} />
                <label className="block space-y-1.5 text-xs font-medium text-softBlack-500">
                  Téléverser une nouvelle image principale (JPEG, PNG ou WebP — 5 Mo max.)
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => void uploadImage(event, (url) => updateHero('image', url))} className="mt-2 block w-full text-sm" />
                </label>
              </div>
            </section>

            <section id="editor-popup" className="scroll-mt-36 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-display text-xl text-burgundy-500">Pop-up d’accueil</h2>
              <p className="mt-1 text-xs text-softBlack-400">Le message et les libellés du formulaire de bienvenue.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {(Object.keys(draft.popup) as Array<keyof SiteSettings['popup']>).map((field) => (
                  <Field
                    key={field}
                    label={field}
                    value={draft.popup[field]}
                    onChange={(value) => updatePopup(field, value)}
                    multiline={field === 'paragraph' || field === 'consentLabel' || field === 'consentHint'}
                  />
                ))}
              </div>
            </section>

            <section id="editor-collections" className="scroll-mt-36 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-display text-xl text-burgundy-500">Collections</h2>
              <p className="mt-1 text-xs text-softBlack-400">Présentez les collections et associez leurs visuels.</p>
              <div className="mt-5 space-y-6">
                {draft.collections.map((collection, index) => (
                  <div key={collection.id} className="grid gap-4 border-t border-stone-200 pt-5 sm:grid-cols-2">
                    <Field label="Nom" value={collection.name} onChange={(value) => updateCollection(index, 'name', value)} />
                    <Field label="Signification" value={collection.meaning} onChange={(value) => updateCollection(index, 'meaning', value)} />
                    <Field label="Texte" value={collection.text} onChange={(value) => updateCollection(index, 'text', value)} multiline />
                    <Field label="Adresse de l’image" value={collection.image} onChange={(value) => updateCollection(index, 'image', value)} />
                    <label className="block space-y-1.5 text-xs font-medium text-softBlack-500">
                      Téléverser une image pour {collection.name}
                      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => void uploadImage(event, (url) => updateCollection(index, 'image', url))} className="mt-2 block w-full text-sm" />
                    </label>
                  </div>
                ))}
              </div>
            </section>

            <section id="editor-care" className="scroll-mt-36 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-display text-xl text-burgundy-500">Conseils d’entretien</h2>
              <p className="mt-1 text-xs text-softBlack-400">Modifiez les conseils par matière ; chaque ligne devient un conseil.</p>
              <div className="mt-5 space-y-6">
                {draft.careSections.map((section, index) => (
                  <div key={section.material} className="grid gap-4 border-t border-stone-200 pt-5 sm:grid-cols-2">
                    <Field label="Matière" value={section.material} onChange={(value) => updateCareSection(index, 'material', value)} />
                    <Field label="Titre" value={section.title} onChange={(value) => updateCareSection(index, 'title', value)} />
                    <Field label="Conseils (un par ligne)" value={section.tips.join('\n')} onChange={(value) => updateCareSection(index, 'tips', value)} multiline />
                  </div>
                ))}
              </div>
            </section>

            <section id="editor-messages" className="scroll-mt-36 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-display text-xl text-burgundy-500">Gammes et messages</h2>
              <p className="mt-1 text-xs text-softBlack-400">Les gammes et les textes affichés dans les différentes sections.</p>
              <div className="mt-5 space-y-6">
                {draft.gamaLines.map((line, index) => (
                  <div key={line.name} className="grid gap-4 border-t border-stone-200 pt-5 sm:grid-cols-2">
                    <Field label="Nom de la gamme" value={line.name} onChange={(value) => updateGamaLine(index, 'name', value)} />
                    <Field label="Description" value={line.description} onChange={(value) => updateGamaLine(index, 'description', value)} multiline />
                  </div>
                ))}
                <div className="grid gap-4 border-t border-stone-200 pt-5 sm:grid-cols-2">
                  {(Object.keys(draft.messages) as Array<keyof SiteSettings['messages']>).map((field) => (
                    <Field
                      key={field}
                      label={field}
                      value={draft.messages[field]}
                      onChange={(value) => updateMessage(field, value)}
                      multiline
                    />
                  ))}
                </div>
              </div>
            </section>

            <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-300 bg-white/95 p-3 shadow-xl shadow-burgundy-500/10 backdrop-blur">
              <p role="status" className={`flex items-center gap-2 text-sm ${contentMessage && contentMessage !== 'Modifications enregistrées.' ? 'text-wine-600' : 'text-softBlack-500'}`}>
                {contentMessage === 'Modifications enregistrées.' ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : null}
                {contentMessage || (settingsLoading ? 'Chargement du contenu…' : hasUnsavedChanges ? 'Modifications non enregistrées' : 'Contenu enregistré')}
              </p>
              <button
                type="submit"
                disabled={saving || uploading || settingsLoading || !hasUnsavedChanges}
                className="flex items-center gap-2 rounded-xl bg-majorelle-500 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-majorelle-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
                Enregistrer
              </button>
            </div>
          </form>
        ) : (
          <section role="tabpanel" className="rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-wine-500">Base de contacts</p>
                <h2 className="mt-1 font-display text-2xl text-burgundy-500">Vos contacts</h2>
                <p className="mt-1 text-xs text-softBlack-400">
                  {contactCount === null ? 'Chargement du total…' : `${contactCount} résultat${contactCount > 1 ? 's' : ''}`}
                  {' · '}Données en lecture seule
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void loadContacts()} disabled={contactsLoading} className="flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2.5 text-xs text-softBlack-500 transition-colors hover:bg-ivory-100 disabled:opacity-60">
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Actualiser
                </button>
                <button type="button" onClick={() => void exportContacts()} disabled={exporting} className="flex items-center gap-2 rounded-lg bg-majorelle-500 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-majorelle-600 disabled:opacity-60">
                  {exporting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
                  Exporter tous les contacts
                </button>
              </div>
            </div>
            <div className="mt-6 grid gap-3 rounded-xl bg-[#f7f5f1] p-3 sm:grid-cols-[minmax(0,1fr)_220px] sm:p-4">
              <label className="relative block">
                <span className="sr-only">Rechercher une adresse e-mail</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-softBlack-400" aria-hidden />
                <input
                  type="search"
                  value={emailSearch}
                  onChange={(event) => setEmailSearch(event.target.value)}
                  placeholder="Rechercher par e-mail"
                  className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-10 pr-3 text-sm text-softBlack-600 outline-none transition focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15"
                />
              </label>
              <label className="block">
                <span className="sr-only">Filtrer par consentement marketing</span>
                <select
                  value={consentFilter}
                  onChange={(event) => setConsentFilter(event.target.value as typeof consentFilter)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-softBlack-500 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15"
                >
                  <option value="all">Tous les consentements</option>
                  <option value="yes">Consentement donné</option>
                  <option value="no">Sans consentement</option>
                </select>
              </label>
            </div>
            {(emailSearch || consentFilter !== 'all') && (
              <button
                type="button"
                onClick={() => { setEmailSearch(''); setConsentFilter('all'); }}
                className="mt-3 text-xs text-majorelle-600 underline-offset-4 hover:underline"
              >
                Effacer les filtres
              </button>
            )}
            {contactsError && <p role="alert" className="mt-4 rounded-lg bg-wine-500/10 p-3 text-sm text-wine-600">{contactsError}</p>}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-stone-200 bg-[#fbfaf8] text-[10px] uppercase tracking-wider text-softBlack-400">
                  <tr>
                    <th className="px-3 py-3.5 font-medium">Contact</th>
                    <th className="px-3 py-3.5 font-medium">Téléphone</th>
                    <th className="px-3 py-3.5 font-medium">Consentement</th>
                    <th className="px-3 py-3.5 font-medium">Date d’inscription</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {contacts.map((contact) => (
                    <tr key={contact.id} className="transition-colors hover:bg-[#fbfaf8]">
                      <td className="px-3 py-4">
                        <p className="font-medium text-softBlack-600">{contact.first_name}</p>
                        <a href={`mailto:${contact.email}`} className="mt-0.5 inline-block text-xs text-majorelle-600 hover:underline">{contact.email}</a>
                      </td>
                      <td className="px-3 py-4 text-sm text-softBlack-500">{contact.phone || '—'}</td>
                      <td className="px-3 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${contact.marketing_consent ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-softBlack-400'}`}>
                          {contact.marketing_consent ? 'Oui' : 'Non'}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-xs text-softBlack-500">{new Date(contact.created_at).toLocaleString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!contactsLoading && contacts.length === 0 && !contactsError && (
                <div className="py-12 text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ivory-100 text-softBlack-400">
                    <Users className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="mt-3 text-sm font-medium text-softBlack-500">
                    {emailSearch || consentFilter !== 'all' ? 'Aucun résultat pour ces filtres.' : 'Aucun contact pour le moment.'}
                  </p>
                  <p className="mt-1 text-xs text-softBlack-400">Les nouveaux contacts apparaîtront ici.</p>
                </div>
              )}
              {contactsLoading && <p className="py-8 text-center text-sm text-softBlack-400">Actualisation des contacts…</p>}
            </div>
            {contactCount !== null && contacts.length < contactCount && (
              <button
                type="button"
                onClick={() => void loadContacts(contacts.length, true)}
                disabled={contactsLoading}
                className="mt-4 rounded-lg border border-stone-300 px-4 py-2.5 text-xs text-softBlack-500 transition-colors hover:bg-ivory-100 disabled:opacity-60"
              >
                Charger les contacts suivants
              </button>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
