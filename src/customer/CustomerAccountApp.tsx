import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, ArrowRight, BadgeCheck, Loader2, LogOut, Mail, Package, Save, ShieldCheck, UserRound } from 'lucide-react';
import SykaLogo from '@/components/SykaLogo';
import { supabase } from '@/lib/supabase';

interface CustomerProfile {
  user_id: string;
  email: string;
  first_name: string;
  phone: string | null;
  marketing_consent: boolean;
  signup_source: string;
  created_at: string;
  updated_at: string;
}

export default function CustomerAccountApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [firstName, setFirstName] = useState('');
  const [phone, setPhone] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [email, setEmail] = useState('');
  const [requestBusy, setRequestBusy] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [message, setMessage] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setProfileError(error.message);
      setSession(data.session);
      setAuthLoading(false);
    }).catch((error: unknown) => {
      if (!active) return;
      setProfileError(error instanceof Error ? error.message : 'Impossible de vérifier la session.');
      setAuthLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!session) {
      setProfile(null);
      setProfileLoading(false);
      return () => { active = false; };
    }

    setProfileLoading(true);
    setProfileError('');
    void (async () => {
      try {
        const { data, error } = await supabase
          .from('customer_profiles')
          .select('user_id, email, first_name, phone, marketing_consent, signup_source, created_at, updated_at')
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (!active) return;
        if (error) throw error;
        if (!data) {
          setProfileError('Aucun profil client n’est associé à ce compte. Vérifiez que le compte a été créé depuis l’espace client.');
          return;
        }
        const customerProfile = data as CustomerProfile;
        setProfile(customerProfile);
        setFirstName(customerProfile.first_name);
        setPhone(customerProfile.phone ?? '');
        setMarketingConsent(customerProfile.marketing_consent);
      } catch (error) {
        if (active) setProfileError(error instanceof Error ? error.message : 'Impossible de charger votre profil.');
      } finally {
        if (active) setProfileLoading(false);
      }
    })();

    return () => { active = false; };
  }, [session]);

  async function requestMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/compte`,
          shouldCreateUser: true,
          data: {
            account_type: 'customer',
            first_name: firstName.trim(),
            phone: phone.trim() || null,
            marketing_consent: marketingConsent,
            signup_source: 'qr_thankyou_card',
          },
        },
      });
      if (error) throw error;
      setEmailSent(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Impossible d’envoyer le lien de connexion.');
    } finally {
      setRequestBusy(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setProfileSaving(true);
    setMessage('');
    try {
      const { data, error } = await supabase
        .from('customer_profiles')
        .update({
          first_name: firstName.trim(),
          phone: phone.trim() || null,
          marketing_consent: marketingConsent,
        })
        .eq('user_id', session.user.id)
        .select('user_id, email, first_name, phone, marketing_consent, signup_source, created_at, updated_at')
        .single();
      if (error) throw error;
      setProfile(data as CustomerProfile);
      setMessage('Profil enregistré.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Impossible d’enregistrer votre profil.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(error.message);
    else {
      setEmailSent(false);
      setMessage('');
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f5f1]">
      <header className="border-b border-stone-300/70 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a href="/" aria-label="SYKA — retour au site"><SykaLogo className="h-10" /></a>
          {session ? (
            <button type="button" onClick={() => void signOut()} className="flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-xs text-softBlack-500 hover:bg-ivory-100">
              <LogOut className="h-4 w-4" aria-hidden />
              Se déconnecter
            </button>
          ) : (
            <a href="/" className="flex items-center gap-1.5 text-xs text-softBlack-400 hover:text-burgundy-500">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              Retour au site
            </a>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-9 sm:py-14">
        {authLoading ? (
          <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-softBlack-400">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Vérification de votre compte…
          </div>
        ) : session ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,.85fr)]">
            <section className="rounded-3xl border border-stone-300/70 bg-white p-6 shadow-sm sm:p-9">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-majorelle-500/10 text-majorelle-600">
                  <UserRound className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-wine-500">Espace client SYKA</p>
                  <h1 className="mt-1 font-display text-3xl text-burgundy-500">Mon profil</h1>
                </div>
              </div>

              {profileLoading ? (
                <p className="mt-8 flex items-center gap-2 text-sm text-softBlack-400"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Chargement de votre profil…</p>
              ) : profileError ? (
                <p role="alert" className="mt-7 rounded-xl border border-wine-500/15 bg-wine-500/5 p-4 text-sm leading-6 text-wine-600">{profileError}</p>
              ) : profile && (
                <>
                  <p className="mt-4 text-sm leading-6 text-softBlack-400">Mettez à jour vos coordonnées et vos préférences de contact.</p>
                  <form onSubmit={saveProfile} className="mt-7 space-y-4">
                    <label className="block space-y-2">
                      <span className="text-xs font-medium text-softBlack-500">Adresse e-mail</span>
                      <input type="email" value={profile.email} readOnly className="w-full cursor-not-allowed rounded-xl border border-stone-200 bg-[#f7f5f1] px-4 py-3 text-sm text-softBlack-400" />
                      <span className="block text-[10px] text-softBlack-400">Pour modifier votre e-mail, contactez le service client.</span>
                    </label>
                    <label className="block space-y-2">
                      <span className="text-xs font-medium text-softBlack-500">Prénom</span>
                      <input type="text" autoComplete="given-name" maxLength={80} required value={firstName} onChange={(event) => setFirstName(event.target.value)} className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-softBlack-600 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                    </label>
                    <label className="block space-y-2">
                      <span className="text-xs font-medium text-softBlack-500">Téléphone (facultatif)</span>
                      <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-softBlack-600 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                    </label>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#f7f5f1] p-4">
                      <input type="checkbox" checked={marketingConsent} onChange={(event) => setMarketingConsent(event.target.checked)} className="mt-0.5 h-4 w-4 accent-majorelle-500" />
                      <span className="text-xs leading-5 text-softBlack-500">J’accepte de recevoir les actualités et nouveautés SYKA. Cette préférence est facultative et modifiable à tout moment.</span>
                    </label>
                    {message && <p role="status" className={`rounded-lg px-3 py-2 text-xs ${message === 'Profil enregistré.' ? 'bg-emerald-50 text-emerald-700' : 'bg-wine-500/10 text-wine-600'}`}>{message}</p>}
                    <button type="submit" disabled={profileSaving || profileLoading} className="flex items-center gap-2 rounded-xl bg-majorelle-500 px-5 py-3 text-xs font-medium text-white transition-colors hover:bg-majorelle-600 disabled:opacity-60">
                      {profileSaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
                      Enregistrer mon profil
                    </button>
                  </form>
                </>
              )}
            </section>

            <aside className="space-y-5">
              <section className="rounded-3xl border border-stone-300/70 bg-white p-6 shadow-sm">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-camel-400/20 text-wine-500"><Package className="h-5 w-5" aria-hidden /></span>
                <h2 className="mt-4 font-display text-2xl text-burgundy-500">Mes achats</h2>
                <p className="mt-2 text-sm leading-6 text-softBlack-400">L’historique des articles achetés sera disponible après connexion à la boutique. Aucun achat n’est supposé ni enregistré sans cette source.</p>
                <div className="mt-4 rounded-xl bg-[#f7f5f1] p-3 text-xs leading-5 text-softBlack-500">
                  <span className="font-medium text-burgundy-500">Campagne d’origine</span>
                  <p className="mt-1">{profile?.signup_source === 'qr_thankyou_card' ? 'QR code carte de remerciement SYKA' : 'Non renseignée'}</p>
                </div>
              </section>
              <section className="rounded-3xl border border-stone-300/70 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden />
                  <h2 className="font-medium text-burgundy-500">Vos données</h2>
                </div>
                <p className="mt-2 text-xs leading-5 text-softBlack-400">Votre profil est privé. Seuls vous et l’équipe SYKA autorisée pouvez consulter les informations associées à votre compte.</p>
              </section>
            </aside>
          </div>
        ) : (
          <section className="mx-auto max-w-lg rounded-3xl border border-stone-300/70 bg-white p-6 shadow-xl shadow-burgundy-500/5 sm:p-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-majorelle-500/10 text-majorelle-600">
              <Mail className="h-5 w-5" aria-hidden />
            </div>
            <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.22em] text-wine-500">Espace client SYKA</p>
            <h1 className="mt-2 font-display text-4xl text-burgundy-500">{emailSent ? 'Vérifiez votre e-mail.' : 'Votre compte, en toute simplicité.'}</h1>
            {emailSent ? (
              <div className="mt-5 space-y-4">
                <p className="text-sm leading-6 text-softBlack-400">Nous avons envoyé un lien de connexion à <strong className="font-medium text-softBlack-600">{email}</strong>. Ouvrez-le sur cet appareil pour accéder à votre profil.</p>
                <p className="rounded-xl bg-[#f7f5f1] p-4 text-xs leading-5 text-softBlack-500">Si c’est votre première visite, le lien créera votre compte client. Aucun compte administrateur n’est créé par ce parcours.</p>
                <button type="button" onClick={() => setEmailSent(false)} className="text-xs text-majorelle-600 underline-offset-4 hover:underline">Utiliser une autre adresse</button>
              </div>
            ) : (
              <>
                <p className="mt-3 text-sm leading-6 text-softBlack-400">Créez ou retrouvez votre compte client avec un lien sécurisé envoyé par e-mail — sans mot de passe.</p>
                <form onSubmit={requestMagicLink} className="mt-7 space-y-4">
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-softBlack-500">Prénom</span>
                    <input type="text" autoComplete="given-name" maxLength={80} required value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Votre prénom" className="w-full rounded-xl border border-stone-300 bg-[#fbfaf8] px-4 py-3 text-sm outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                  </label>
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-softBlack-500">Adresse e-mail</span>
                    <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.com" className="w-full rounded-xl border border-stone-300 bg-[#fbfaf8] px-4 py-3 text-sm outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                  </label>
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-softBlack-500">Téléphone (facultatif)</span>
                    <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Votre numéro de téléphone" className="w-full rounded-xl border border-stone-300 bg-[#fbfaf8] px-4 py-3 text-sm outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/15" />
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#f7f5f1] p-4">
                    <input type="checkbox" checked={marketingConsent} onChange={(event) => setMarketingConsent(event.target.checked)} className="mt-0.5 h-4 w-4 accent-majorelle-500" />
                    <span className="text-xs leading-5 text-softBlack-500">Je souhaite recevoir les actualités et nouveautés SYKA. (Facultatif)</span>
                  </label>
                  {message && <p role="alert" className="rounded-xl border border-wine-500/15 bg-wine-500/5 p-3 text-xs text-wine-600">{message}</p>}
                  <button type="submit" disabled={requestBusy} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-majorelle-500 px-5 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-majorelle-600 disabled:opacity-60">
                    {requestBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <>Recevoir mon lien sécurisé<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></>}
                  </button>
                </form>
              </>
            )}
            <p className="mt-5 flex items-center justify-center gap-1.5 text-[10px] text-softBlack-400">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden />
              L’inscription client ne donne aucun accès administrateur.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
