import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Download,
  FileText,
  Image,
  Loader2,
  LogOut,
  Mail,
  Menu,
  NotebookPen,
  Phone,
  RefreshCw,
  ScanLine,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
  X,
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
  crm_status: ContactStatus;
  crm_tags: string[];
  crm_notes: string;
  crm_follow_up_at: string | null;
  crm_updated_at: string | null;
}

interface CustomerAccount {
  user_id: string;
  email: string;
  first_name: string;
  phone: string | null;
  marketing_consent: boolean;
  signup_source: string;
  created_at: string;
}

type ContactStatus = 'new' | 'to_contact' | 'contacted' | 'customer' | 'archived';
type AdminPage = 'overview' | 'contacts' | 'customers' | 'content' | 'settings';

const CONTACT_STATUSES: Array<{ value: ContactStatus; label: string; tone: string }> = [
  { value: 'new', label: 'Nouveau', tone: 'bg-sky-50 text-sky-700' },
  { value: 'to_contact', label: 'À contacter', tone: 'bg-amber-50 text-amber-700' },
  { value: 'contacted', label: 'Contacté', tone: 'bg-violet-50 text-violet-700' },
  { value: 'customer', label: 'Client', tone: 'bg-emerald-50 text-emerald-700' },
  { value: 'archived', label: 'Archivé', tone: 'bg-stone-100 text-softBlack-400' },
];

const ADMIN_NAV: Array<{ id: AdminPage; label: string; icon: typeof Users }> = [
  { id: 'overview', label: 'Vue d’ensemble', icon: Sparkles },
  { id: 'contacts', label: 'Contacts CRM', icon: Users },
  { id: 'customers', label: 'Comptes clients', icon: BadgeCheck },
  { id: 'content', label: 'Contenu du site', icon: FileText },
  { id: 'settings', label: 'Mon compte', icon: ShieldCheck },
];

const CONTACT_PAGE_SIZE = 50;
const CUSTOMER_PAGE_SIZE = 50;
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

function escapePostgrestSearch(value: string): string {
  return value.replace(/[\\%_*(),]/g, '\\$&');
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
    'crm_status',
    'crm_tags',
    'crm_notes',
    'crm_follow_up_at',
  ];
  const rows = [
    columns.map((column) => escapeCsv(column)).join(','),
    ...contacts.map((contact) => columns.map((column) => escapeCsv(
      column === 'crm_tags' ? contact.crm_tags.join(', ')
        : contact[column],
    )).join(',')),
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
  const [activePage, setActivePage] = useState<AdminPage>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [emailSearch, setEmailSearch] = useState('');
  const [consentFilter, setConsentFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ContactStatus>('all');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactDetails, setContactDetails] = useState<{ status: ContactStatus; tags: string; notes: string; followUpAt: string }>({
    status: 'new',
    tags: '',
    notes: '',
    followUpAt: '',
  });
  const [savingContact, setSavingContact] = useState(false);
  const [contactSaveMessage, setContactSaveMessage] = useState('');
  const [customers, setCustomers] = useState<CustomerAccount[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerPage, setCustomerPage] = useState(0);
  const [customerResultCount, setCustomerResultCount] = useState<number | null>(null);
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [qrScanCount, setQrScanCount] = useState<number | null>(null);
  const [analyticsError, setAnalyticsError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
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
        .from('contact_crm_list')
        .select('id, first_name, email, phone, marketing_consent, source, popup_text_version, created_at, crm_status, crm_tags, crm_notes, crm_follow_up_at, crm_updated_at', { count: 'exact' });
      if (emailSearch.trim()) {
        const searchTerm = escapePostgrestSearch(emailSearch.trim());
        request = request.or(`email.ilike.%${searchTerm}%,first_name.ilike.%${searchTerm}%`);
      }
      if (consentFilter !== 'all') request = request.eq('marketing_consent', consentFilter === 'yes');
      if (statusFilter !== 'all') request = request.eq('crm_status', statusFilter);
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
  }, [consentFilter, emailSearch, statusFilter]);

  const loadCustomers = useCallback(async () => {
    setCustomersLoading(true);
    setCustomersError('');
    try {
      let request = supabase
        .from('customer_profiles')
        .select('user_id, email, first_name, phone, marketing_consent, signup_source, created_at', { count: 'exact' });
      if (customerSearch.trim()) request = request.ilike('email', `%${customerSearch.trim()}%`);
      const { data, error, count } = await request
        .order('created_at', { ascending: false })
        .range(customerPage * CUSTOMER_PAGE_SIZE, (customerPage + 1) * CUSTOMER_PAGE_SIZE - 1);
      if (error) throw error;
      setCustomers((data ?? []) as CustomerAccount[]);
      setCustomerResultCount(count);
    } catch (error) {
      setCustomersError(error instanceof Error ? error.message : 'Impossible de charger les comptes clients.');
    } finally {
      setCustomersLoading(false);
    }
  }, [customerPage, customerSearch]);

  useEffect(() => {
    if (activePage === 'customers') {
      const timer = window.setTimeout(() => void loadCustomers(), 250);
      return () => window.clearTimeout(timer);
    }
    if (activePage !== 'contacts' && activePage !== 'overview') return;
    const timer = window.setTimeout(() => void loadContacts(), 250);
    return () => window.clearTimeout(timer);
  }, [activePage, loadContacts, loadCustomers]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { count, error } = await supabase
          .from('contact_crm_list')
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
    let active = true;
    void (async () => {
      try {
        const [{ count: accounts, error: accountError }, { count: scans, error: scanError }] = await Promise.all([
          supabase.from('customer_profiles').select('user_id', { count: 'exact', head: true }),
          supabase.from('qr_scan_events').select('id', { count: 'exact', head: true }),
        ]);
        if (!active) return;
        if (accountError) throw accountError;
        if (scanError) throw scanError;
        setCustomerCount(accounts);
        setQrScanCount(scans);
      } catch (error) {
        if (active) setAnalyticsError(error instanceof Error ? error.message : 'Impossible de charger les statistiques de campagne.');
      }
    })();
    return () => { active = false; };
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
          .from('contact_crm_list')
          .select('id, first_name, email, phone, marketing_consent, source, popup_text_version, created_at, crm_status, crm_tags, crm_notes, crm_follow_up_at, crm_updated_at')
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

  function navigateTo(page: AdminPage) {
    setActivePage(page);
    setMobileNavOpen(false);
    if (page === 'contacts') {
      setSelectedContact(null);
      setContactSaveMessage('');
    }
  }

  function openContact(contact: Contact) {
    setSelectedContact(contact);
    setContactDetails({
      status: contact.crm_status,
      tags: contact.crm_tags.join(', '),
      notes: contact.crm_notes,
      followUpAt: contact.crm_follow_up_at
        ? (() => {
            const date = new Date(contact.crm_follow_up_at);
            date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
            return date.toISOString().slice(0, 16);
          })()
        : '',
    });
    setContactSaveMessage('');
  }

  async function saveSelectedContact() {
    if (!selectedContact) return;
    setSavingContact(true);
    setContactSaveMessage('');
    const values = {
      status: contactDetails.status,
      tags: contactDetails.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      notes: contactDetails.notes.trim(),
      follow_up_at: contactDetails.followUpAt ? new Date(contactDetails.followUpAt).toISOString() : null,
    };
    try {
      const { data, error } = await supabase
        .from('contact_crm')
        .update(values)
        .eq('contact_id', selectedContact.id)
        .select('contact_id')
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        const { error: insertError } = await supabase
          .from('contact_crm')
          .insert({ contact_id: selectedContact.id, ...values });
        if (insertError) throw insertError;
      }
      const updatedContact = {
        ...selectedContact,
        crm_status: values.status,
        crm_tags: values.tags,
        crm_notes: values.notes,
        crm_follow_up_at: values.follow_up_at,
      };
      setSelectedContact(updatedContact);
      await loadContacts();
      setContactSaveMessage('Fiche contact enregistrée.');
    } catch (error) {
      setContactSaveMessage(error instanceof Error ? error.message : 'Impossible d’enregistrer la fiche contact.');
    } finally {
      setSavingContact(false);
    }
  }

  async function updateAdminPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUpdatingPassword(true);
    setPasswordMessage('');
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setPasswordMessage('Mot de passe mis à jour.');
    } catch (error) {
      setPasswordMessage(error instanceof Error ? error.message : 'Impossible de modifier le mot de passe.');
    } finally {
      setUpdatingPassword(false);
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
    <div className="min-h-screen bg-[#f7f5f1] lg:flex">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-stone-300/70 bg-white lg:flex">
        <a href="/" aria-label="SYKA — revenir au site" className="flex h-[73px] items-center gap-3 border-b border-stone-200 px-6">
          <SykaLogo className="h-10" />
          <span className="border-l border-stone-300 pl-3 text-[10px] uppercase tracking-[0.18em] text-softBlack-400">Admin</span>
        </a>
        <div className="px-4 pt-6">
          <p className="px-3 text-[10px] font-medium uppercase tracking-[0.2em] text-softBlack-400">Espace de travail</p>
          <nav className="mt-3 space-y-1" aria-label="Navigation admin">
            {ADMIN_NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigateTo(id)}
                aria-current={activePage === id ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition-colors ${
                  activePage === id
                    ? 'bg-burgundy-500 text-white shadow-md shadow-burgundy-500/10'
                    : 'text-softBlack-500 hover:bg-ivory-100 hover:text-burgundy-500'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="flex-1">{label}</span>
                {id === 'contacts' && totalContactCount !== null && (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${activePage === id ? 'bg-white/15 text-white' : 'bg-stone-100 text-softBlack-400'}`}>
                    {totalContactCount}
                  </span>
                )}
                {id === 'customers' && customerCount !== null && (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${activePage === id ? 'bg-white/15 text-white' : 'bg-stone-100 text-softBlack-400'}`}>
                    {customerCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="mt-auto border-t border-stone-200 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-[#f7f5f1] p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-burgundy-500 text-sm font-medium text-white">
              {(session.user.email?.[0] ?? 'A').toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-burgundy-500">{session.user.email}</span>
              <span className="mt-0.5 block text-[10px] text-softBlack-400">Administrateur</span>
            </span>
            <button type="button" onClick={() => navigateTo('settings')} aria-label="Ouvrir mon compte" className="rounded-md p-1.5 text-softBlack-400 hover:bg-white hover:text-burgundy-500">
              <ShieldCheck className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:pl-64">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-burgundy-500 text-ivory-50 shadow-lg shadow-burgundy-500/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Ouvrir la navigation" onClick={() => setMobileNavOpen((open) => !open)} className="rounded-lg border border-white/15 p-2 text-ivory-100 lg:hidden">
              {mobileNavOpen ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-widest2 text-ivory-200">Administration SYKA</p>
              <h1 className="mt-1 font-display text-xl sm:text-2xl">{ADMIN_NAV.find((item) => item.id === activePage)?.label}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-ivory-50/15 bg-ivory-50/5 px-3 py-2 text-[11px] text-ivory-200 md:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-camel-400" aria-hidden />
              Session sécurisée
            </span>
            <a href="/" target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-ivory-200 transition-colors hover:bg-ivory-50/10 hover:text-white sm:flex">
              Voir le site
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </a>
            <button type="button" onClick={() => void handleSignOut()} className="flex items-center gap-2 rounded-lg border border-ivory-50/20 px-3 py-2 text-xs transition-colors hover:bg-ivory-50/10">
              <LogOut className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Se déconnecter</span>
            </button>
          </div>
        </div>
      </header>

      {mobileNavOpen && (
        <nav className="fixed inset-x-0 top-[65px] z-30 border-b border-stone-300 bg-white p-3 shadow-xl lg:hidden" aria-label="Navigation admin mobile">
          {ADMIN_NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => navigateTo(id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm ${activePage === id ? 'bg-burgundy-500 text-white' : 'text-softBlack-500 hover:bg-ivory-100'}`}>
              <Icon className="h-4 w-4" aria-hidden />
              {label}
              {id === 'contacts' && totalContactCount !== null && <span className="ml-auto text-xs">{totalContactCount}</span>}
              {id === 'customers' && customerCount !== null && <span className="ml-auto text-xs">{customerCount}</span>}
            </button>
          ))}
        </nav>
      )}

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {signOutError && <p role="alert" className="mb-5 rounded-xl border border-wine-500/15 bg-wine-500/5 p-4 text-sm text-wine-600">{signOutError}</p>}
        {activePage === 'overview' && (
        <section className="mb-7">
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

        <div className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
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
          <article className="flex items-center gap-4 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <BadgeCheck className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-softBlack-400">Comptes clients</p>
              <p className="mt-1 text-xl font-medium text-burgundy-500">{customerCount ?? '—'}</p>
            </div>
            <button type="button" onClick={() => navigateTo('customers')} className="ml-auto text-[10px] text-majorelle-600 hover:underline">Voir</button>
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <ScanLine className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-softBlack-400">Visites campagne QR</p>
              <p className="mt-1 text-xl font-medium text-burgundy-500">{qrScanCount ?? '—'}</p>
            </div>
            <span className="ml-auto text-[10px] text-softBlack-400">Chargements</span>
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
        {analyticsError && <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">Statistiques clients/QR indisponibles : {analyticsError}. Vérifiez que la dernière migration Supabase a été appliquée.</p>}

          <section className="overflow-hidden rounded-2xl border border-stone-300/70 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 py-4">
              <div>
                <h2 className="font-display text-xl text-burgundy-500">Contacts récents</h2>
                <p className="mt-1 text-xs text-softBlack-400">Les dernières personnes accueillies via le QR code.</p>
              </div>
              <button type="button" onClick={() => navigateTo('contacts')} className="rounded-lg border border-stone-300 px-3 py-2 text-xs text-softBlack-500 transition-colors hover:bg-ivory-100">
                Ouvrir le CRM
              </button>
            </div>
            {contactsLoading ? (
              <p className="px-5 py-8 text-center text-sm text-softBlack-400">Chargement des contacts…</p>
            ) : contactsError ? (
              <p role="alert" className="px-5 py-8 text-center text-sm text-wine-600">{contactsError}</p>
            ) : contacts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-softBlack-400">Aucun contact à afficher pour le moment.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {contacts.slice(0, 6).map((contact) => (
                  <button key={contact.id} type="button" onClick={() => { openContact(contact); setActivePage('contacts'); }} className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#fbfaf8]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ivory-100 text-xs font-medium text-burgundy-500">{contact.first_name.slice(0, 1).toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-softBlack-600">{contact.first_name}</span>
                      <span className="mt-0.5 block truncate text-xs text-softBlack-400">{contact.email}</span>
                    </span>
                    <span className={`hidden rounded-full px-2.5 py-1 text-[10px] font-medium sm:inline-flex ${CONTACT_STATUSES.find((status) => status.value === contact.crm_status)?.tone ?? 'bg-stone-100 text-softBlack-400'}`}>
                      {CONTACT_STATUSES.find((status) => status.value === contact.crm_status)?.label ?? 'Nouveau'}
                    </span>
                    <span className="hidden text-xs text-softBlack-400 md:block">{new Date(contact.created_at).toLocaleDateString('fr-FR')}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </section>
        )}

        {activePage === 'content' ? (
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
        ) : activePage === 'contacts' ? (
          <section role="tabpanel" className="rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-wine-500">Base de contacts</p>
                <h2 className="mt-1 font-display text-2xl text-burgundy-500">Vos contacts</h2>
                <p className="mt-1 text-xs text-softBlack-400">
                  {contactCount === null ? 'Chargement du total…' : `${contactCount} contact${contactCount > 1 ? 's' : ''}`}
                  {' · '}les coordonnées d’origine restent protégées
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
            <div className="mt-6 grid gap-3 rounded-xl bg-[#f7f5f1] p-3 sm:grid-cols-[minmax(0,1fr)_190px_190px] sm:p-4">
              <label className="relative block">
                <span className="sr-only">Rechercher un contact</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-softBlack-400" aria-hidden />
                <input
                  type="search"
                  value={emailSearch}
                  onChange={(event) => setEmailSearch(event.target.value)}
                  placeholder="Rechercher par e-mail ou prénom"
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
              <label className="block">
                <span className="sr-only">Filtrer par statut CRM</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-softBlack-500 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15"
                >
                  <option value="all">Tous les statuts</option>
                  {CONTACT_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                </select>
              </label>
            </div>
            {(emailSearch || consentFilter !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => { setEmailSearch(''); setConsentFilter('all'); setStatusFilter('all'); }}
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
                    <th className="px-3 py-3.5 font-medium">Suivi</th>
                    <th className="px-3 py-3.5 font-medium">Consentement</th>
                    <th className="px-3 py-3.5 font-medium">Date d’inscription</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {contacts.map((contact) => (
                    <tr
                      key={contact.id}
                      tabIndex={0}
                      onClick={() => openContact(contact)}
                      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') openContact(contact); }}
                      className="cursor-pointer transition-colors hover:bg-[#fbfaf8] focus:bg-[#fbfaf8] focus:outline-none"
                    >
                      <td className="px-3 py-4">
                        <p className="font-medium text-softBlack-600">{contact.first_name}</p>
                        <a href={`mailto:${contact.email}`} className="mt-0.5 inline-block text-xs text-majorelle-600 hover:underline">{contact.email}</a>
                      </td>
                      <td className="px-3 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${CONTACT_STATUSES.find((status) => status.value === contact.crm_status)?.tone ?? 'bg-stone-100 text-softBlack-400'}`}>
                          {CONTACT_STATUSES.find((status) => status.value === contact.crm_status)?.label ?? 'Nouveau'}
                        </span>
                        {contact.crm_follow_up_at && (
                          <span className="mt-1 block text-[10px] text-softBlack-400">
                            Relance {new Date(contact.crm_follow_up_at).toLocaleDateString('fr-FR')}
                          </span>
                        )}
                        {contact.crm_tags.length > 0 && (
                          <span className="mt-1 block max-w-48 truncate text-[10px] text-softBlack-400">
                            {contact.crm_tags.join(' · ')}
                          </span>
                        )}
                      </td>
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
                    {emailSearch || consentFilter !== 'all' || statusFilter !== 'all' ? 'Aucun résultat pour ces filtres.' : 'Aucun contact pour le moment.'}
                  </p>
                  <p className="mt-1 text-xs text-softBlack-400">Les nouveaux scans et inscriptions apparaîtront ici.</p>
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
            {selectedContact && (
              <div className="fixed inset-0 z-50 flex justify-end bg-burgundy-500/35 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedContact(null); }}>
                <section role="dialog" aria-modal="true" aria-labelledby="contact-panel-title" className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-[#fbfaf8] shadow-2xl">
                  <header className="sticky top-0 z-10 flex items-start justify-between border-b border-stone-200 bg-white px-5 py-5 sm:px-7">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-wine-500">Fiche CRM</p>
                      <h3 id="contact-panel-title" className="mt-1 truncate font-display text-2xl text-burgundy-500">{selectedContact.first_name}</h3>
                      <p className="mt-1 truncate text-sm text-softBlack-400">{selectedContact.email}</p>
                    </div>
                    <button type="button" onClick={() => setSelectedContact(null)} aria-label="Fermer la fiche" className="rounded-lg p-2 text-softBlack-400 hover:bg-ivory-100 hover:text-burgundy-500">
                      <X className="h-5 w-5" aria-hidden />
                    </button>
                  </header>
                  <div className="flex-1 space-y-5 p-5 sm:p-7">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <a href={`mailto:${selectedContact.email}`} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm text-majorelle-600 hover:border-majorelle-500/30">
                        <Mail className="h-4 w-4" aria-hidden /> Envoyer un e-mail
                      </a>
                      {selectedContact.phone && (
                        <a href={`tel:${selectedContact.phone}`} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm text-majorelle-600 hover:border-majorelle-500/30">
                          <Phone className="h-4 w-4" aria-hidden /> {selectedContact.phone}
                        </a>
                      )}
                    </div>
                    <section className="rounded-xl border border-stone-200 bg-white p-4">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-softBlack-400">Coordonnées collectées</p>
                      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                        <div><dt className="text-softBlack-400">Date du scan</dt><dd className="mt-1 text-softBlack-600">{new Date(selectedContact.created_at).toLocaleString('fr-FR')}</dd></div>
                        <div><dt className="text-softBlack-400">Consentement marketing</dt><dd className="mt-1 text-softBlack-600">{selectedContact.marketing_consent ? 'Donné' : 'Non donné'}</dd></div>
                        <div><dt className="text-softBlack-400">Origine</dt><dd className="mt-1 text-softBlack-600">{selectedContact.source}</dd></div>
                        <div><dt className="text-softBlack-400">Téléphone</dt><dd className="mt-1 text-softBlack-600">{selectedContact.phone || 'Non renseigné'}</dd></div>
                      </dl>
                    </section>
                    <label className="block space-y-2">
                      <span className="text-xs font-medium text-softBlack-500">Statut commercial</span>
                      <select value={contactDetails.status} onChange={(event) => setContactDetails((current) => ({ ...current, status: event.target.value as ContactStatus }))} className="w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-sm text-softBlack-600 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15">
                        {CONTACT_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                      </select>
                    </label>
                    <label className="block space-y-2">
                      <span className="flex items-center gap-2 text-xs font-medium text-softBlack-500"><Tag className="h-3.5 w-3.5" aria-hidden /> Tags</span>
                      <input value={contactDetails.tags} onChange={(event) => setContactDetails((current) => ({ ...current, tags: event.target.value }))} placeholder="VIP, anniversaire, suivi…" className="w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-sm text-softBlack-600 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                      <span className="block text-[10px] text-softBlack-400">Sépare les tags par une virgule.</span>
                    </label>
                    <label className="block space-y-2">
                      <span className="flex items-center gap-2 text-xs font-medium text-softBlack-500"><CalendarDays className="h-3.5 w-3.5" aria-hidden /> Date de relance</span>
                      <input type="datetime-local" value={contactDetails.followUpAt} onChange={(event) => setContactDetails((current) => ({ ...current, followUpAt: event.target.value }))} className="w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-sm text-softBlack-600 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                    </label>
                    <label className="block space-y-2">
                      <span className="flex items-center gap-2 text-xs font-medium text-softBlack-500"><NotebookPen className="h-3.5 w-3.5" aria-hidden /> Notes internes</span>
                      <textarea rows={6} value={contactDetails.notes} onChange={(event) => setContactDetails((current) => ({ ...current, notes: event.target.value }))} placeholder="Contexte, préférences, suivi à prévoir…" className="w-full resize-y rounded-xl border border-stone-300 bg-white px-3 py-3 text-sm text-softBlack-600 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                    </label>
                    {contactSaveMessage && <p role="status" className={`rounded-lg px-3 py-2 text-xs ${contactSaveMessage === 'Fiche contact enregistrée.' ? 'bg-emerald-50 text-emerald-700' : 'bg-wine-500/10 text-wine-600'}`}>{contactSaveMessage}</p>}
                  </div>
                  <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-stone-200 bg-white p-4 sm:px-7">
                    <button type="button" onClick={() => setSelectedContact(null)} className="rounded-xl border border-stone-300 px-4 py-3 text-xs text-softBlack-500 hover:bg-ivory-100">Fermer</button>
                    <button type="button" onClick={() => void saveSelectedContact()} disabled={savingContact} className="flex items-center gap-2 rounded-xl bg-majorelle-500 px-5 py-3 text-xs font-medium text-white hover:bg-majorelle-600 disabled:opacity-60">
                      {savingContact ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
                      Enregistrer la fiche
                    </button>
                  </footer>
                </section>
              </div>
            )}
          </section>
        ) : activePage === 'customers' ? (
          <section className="overflow-hidden rounded-2xl border border-stone-300/70 bg-white shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 p-5 sm:p-7">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-wine-500">Comptes distincts des contacts CRM</p>
                <h2 className="mt-2 font-display text-3xl text-burgundy-500">Comptes clients</h2>
                <p className="mt-1 text-xs text-softBlack-400">{customerCount === null ? '—' : customerCount} compte(s) client au total</p>
              </div>
              <label className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-softBlack-400" aria-hidden />
                <input type="search" value={customerSearch} onChange={(event) => { setCustomerSearch(event.target.value); setCustomerPage(0); }} placeholder="Rechercher par e-mail…" className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
              </label>
            </div>
            {customersError && <p role="alert" className="m-5 rounded-xl border border-wine-500/15 bg-wine-500/5 p-4 text-sm text-wine-600">{customersError}. Vérifiez que la migration des comptes clients a été appliquée.</p>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#f7f5f1] text-[10px] uppercase tracking-wider text-softBlack-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Client</th>
                    <th className="px-5 py-3 font-medium">Téléphone</th>
                    <th className="px-5 py-3 font-medium">Origine</th>
                    <th className="px-5 py-3 font-medium">Actualités</th>
                    <th className="px-5 py-3 font-medium">Inscription</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {customersLoading ? (
                    <tr><td colSpan={5} className="px-5 py-12 text-center text-softBlack-400"><span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Chargement des comptes…</span></td></tr>
                  ) : customers.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-12 text-center text-sm text-softBlack-400">{customersError ? 'Les comptes ne peuvent pas être affichés.' : customerSearch ? 'Aucun compte ne correspond à cette recherche.' : 'Aucun compte client pour le moment.'}</td></tr>
                  ) : customers.map((customer) => (
                    <tr key={customer.user_id} className="hover:bg-[#fbfaf8]">
                      <td className="px-5 py-4">
                        <p className="font-medium text-burgundy-500">{customer.first_name || 'Prénom non renseigné'}</p>
                        <p className="mt-1 text-xs text-softBlack-400">{customer.email}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-softBlack-500">{customer.phone || '—'}</td>
                      <td className="px-5 py-4 text-xs text-softBlack-500">{customer.signup_source === 'qr_thankyou_card' ? 'QR carte de remerciement' : customer.signup_source}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] ${customer.marketing_consent ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-softBlack-400'}`}>
                          {customer.marketing_consent ? 'Consentement donné' : 'Non consenti'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-softBlack-400">{new Date(customer.created_at).toLocaleDateString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-stone-200 px-5 py-3 text-[10px] leading-5 text-softBlack-400">
              Les achats et articles ne sont pas encore associés aux profils : cette donnée nécessitera une intégration boutique. La campagne QR compte des chargements de page, pas des scans uniques vérifiés.
            </p>
            <div className="flex items-center justify-between gap-3 border-t border-stone-200 px-5 py-3">
              <p className="text-xs text-softBlack-400">
                {customerResultCount ? `${customerPage * CUSTOMER_PAGE_SIZE + 1}–${Math.min((customerPage + 1) * CUSTOMER_PAGE_SIZE, customerResultCount)} sur ${customerResultCount}` : 'Aucun résultat'}
              </p>
              <div className="flex gap-2">
                <button type="button" disabled={customerPage === 0 || customersLoading} onClick={() => setCustomerPage((page) => page - 1)} className="rounded-lg border border-stone-300 px-3 py-2 text-xs text-softBlack-500 hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-40">Précédent</button>
                <button type="button" disabled={(customerPage + 1) * CUSTOMER_PAGE_SIZE >= (customerResultCount ?? 0) || customersLoading} onClick={() => setCustomerPage((page) => page + 1)} className="rounded-lg border border-stone-300 px-3 py-2 text-xs text-softBlack-500 hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-40">Suivant</button>
              </div>
            </div>
          </section>
        ) : activePage === 'settings' ? (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <section className="rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-burgundy-500 text-base font-medium text-white">
                  {(session.user.email?.[0] ?? 'A').toUpperCase()}
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-wine-500">Profil administrateur</p>
                  <h2 className="mt-1 font-display text-2xl text-burgundy-500">{session.user.email}</h2>
                  <p className="mt-1 text-xs text-softBlack-400">Compte administrateur SYKA</p>
                </div>
              </div>
              <dl className="mt-7 divide-y divide-stone-100">
                <div className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-softBlack-400">Adresse e-mail</dt>
                  <dd className="text-right text-softBlack-600">{session.user.email}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-softBlack-400">E-mail confirmé</dt>
                  <dd className="text-right text-softBlack-600">{session.user.email_confirmed_at ? 'Oui' : 'Non'}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-softBlack-400">Compte créé</dt>
                  <dd className="text-right text-softBlack-600">{new Date(session.user.created_at).toLocaleDateString('fr-FR')}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-softBlack-400">Identifiant</dt>
                  <dd className="max-w-[65%] break-all text-right font-mono text-[11px] text-softBlack-500">{session.user.id}</dd>
                </div>
              </dl>
            </section>
            <section className="rounded-2xl border border-stone-300/70 bg-white p-5 shadow-sm sm:p-7">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-wine-500">Sécurité du compte</p>
              <h2 className="mt-1 font-display text-2xl text-burgundy-500">Changer le mot de passe</h2>
              <p className="mt-2 text-sm leading-6 text-softBlack-400">Choisis un mot de passe unique d’au moins 8 caractères.</p>
              <form onSubmit={updateAdminPassword} className="mt-6 space-y-4">
                <label className="block space-y-2">
                  <span className="text-xs font-medium text-softBlack-500">Nouveau mot de passe</span>
                  <input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="w-full rounded-xl border border-stone-300 bg-[#fbfaf8] px-4 py-3 text-sm outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                </label>
                {passwordMessage && <p role="status" className={`rounded-lg px-3 py-2 text-xs ${passwordMessage === 'Mot de passe mis à jour.' ? 'bg-emerald-50 text-emerald-700' : 'bg-wine-500/10 text-wine-600'}`}>{passwordMessage}</p>}
                <button type="submit" disabled={updatingPassword} className="flex items-center gap-2 rounded-xl bg-majorelle-500 px-5 py-3 text-xs font-medium text-white transition-colors hover:bg-majorelle-600 disabled:opacity-60">
                  {updatingPassword && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  Mettre à jour le mot de passe
                </button>
              </form>
            </section>
          </div>
        ) : null}
      </div>
      </div>
    </div>
  );
}
