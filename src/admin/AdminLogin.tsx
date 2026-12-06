import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import SykaLogo from '@/components/SykaLogo';

interface AdminLoginProps {
  recoveryMode: boolean;
  onPasswordUpdated: () => void;
}

export default function AdminLogin({ recoveryMode, onPasswordUpdated }: AdminLoginProps) {
  const [mode, setMode] = useState<'signIn' | 'reset' | 'updatePassword'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (recoveryMode) setMode('updatePassword');
  }, [recoveryMode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');

    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/admin`,
        });
        if (error) throw error;
        setMessage('Si un compte existe pour cette adresse, un lien de réinitialisation va lui être envoyé.');
        return;
      }

      if (mode === 'updatePassword') {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessage('Mot de passe mis à jour.');
        setPassword('');
        setMode('signIn');
        onPasswordUpdated();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error
        ? `Impossible de terminer l’opération : ${error.message}`
        : 'Impossible de terminer l’opération. Réessayez.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f7f5f1] lg:grid-cols-[1.05fr_.95fr]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-burgundy-500 px-12 py-10 text-ivory-50 lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
        <div aria-hidden className="pointer-events-none absolute -right-36 -top-32 h-[28rem] w-[28rem] rounded-full border border-ivory-50/10" />
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-12 h-[20rem] w-[20rem] rounded-full border border-ivory-50/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-32 h-[30rem] w-[30rem] rounded-full border border-camel-400/20" />
        <a href="/" aria-label="SYKA — retour au site" className="relative w-fit">
          <SykaLogo className="h-8" />
        </a>
        <div className="relative max-w-xl">
          <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-camel-400">
            <span className="h-px w-8 bg-camel-400" />
            Espace de gestion privé
          </p>
          <h1 className="mt-6 font-display text-6xl leading-[1.02] xl:text-7xl">
            L’univers SYKA,
            <br />
            <em className="font-display-italic text-camel-400">entre vos mains.</em>
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-ivory-200/75">
            Gérez vos contenus, vos visuels et les contacts de votre communauté depuis un espace unique.
          </p>
          <div className="mt-10 flex items-center gap-3 text-xs text-ivory-200/70">
            <ShieldCheck className="h-4 w-4 text-camel-400" aria-hidden />
            Accès réservé aux comptes administrateurs autorisés
          </div>
        </div>
        <p className="relative text-[10px] uppercase tracking-[0.2em] text-ivory-200/45">SYKA Jewelry · Administration</p>
      </aside>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <a href="/" aria-label="SYKA — retour au site">
              <SykaLogo className="h-7 text-burgundy-500" />
            </a>
            <a href="/" className="flex items-center gap-1 text-xs text-softBlack-400 hover:text-burgundy-500">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              Retour au site
            </a>
          </div>
          <div className="rounded-3xl border border-stone-300/70 bg-white p-6 shadow-xl shadow-burgundy-900/5 sm:p-9">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-majorelle-500/10 text-majorelle-600">
              <KeyRound className="h-5 w-5" aria-hidden />
            </div>
            <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.24em] text-wine-500">Administration SYKA</p>
            <h2 className="mt-2 font-display text-4xl text-burgundy-500">
              {mode === 'updatePassword' ? 'Nouveau mot de passe' : mode === 'reset' ? 'Réinitialiser l’accès' : 'Ravi de vous revoir.'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-softBlack-400">
              {mode === 'updatePassword'
                ? 'Choisissez un nouveau mot de passe pour votre compte.'
                : mode === 'reset'
                  ? 'Un lien sécurisé vous permettra de choisir un nouveau mot de passe.'
                  : 'Connectez-vous avec votre compte administrateur autorisé.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {mode !== 'updatePassword' && (
            <label className="block space-y-2">
              <span className="text-xs font-medium text-softBlack-500">Adresse e-mail</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="vous@exemple.com"
                className="w-full rounded-xl border border-stone-300 bg-[#fbfaf8] px-4 py-3.5 text-sm text-softBlack-600 outline-none transition placeholder:text-softBlack-400 focus:border-majorelle-500 focus:bg-white focus:ring-4 focus:ring-majorelle-500/10"
              />
            </label>
          )}
          {mode !== 'reset' && (
            <label className="block space-y-2">
              <span className="text-xs font-medium text-softBlack-500">{mode === 'updatePassword' ? 'Nouveau mot de passe' : 'Mot de passe'}</span>
              <span className="relative block">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="8 caractères minimum"
                  className="w-full rounded-xl border border-stone-300 bg-[#fbfaf8] px-4 py-3.5 pr-12 text-sm text-softBlack-600 outline-none transition placeholder:text-softBlack-400 focus:border-majorelle-500 focus:bg-white focus:ring-4 focus:ring-majorelle-500/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-softBlack-400 transition-colors hover:text-burgundy-500"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </span>
            </label>
          )}

          {message && (
            <p role="status" className="rounded-xl border border-wine-500/15 bg-wine-500/5 px-4 py-3 text-xs leading-relaxed text-wine-600">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-majorelle-500 px-5 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-white shadow-lg shadow-majorelle-500/15 transition hover:-translate-y-0.5 hover:bg-majorelle-600 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : (
              <>
                {mode === 'signIn' ? 'Se connecter'
                  : mode === 'reset' ? 'Envoyer le lien'
                    : 'Modifier le mot de passe'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </>
            )}
          </button>
        </form>

        {!recoveryMode && mode !== 'updatePassword' && (
          <div className="mt-5">
            {mode === 'signIn' && (
              <button
                type="button"
                onClick={() => { setMode('reset'); setMessage(''); }}
                className="block w-full text-center text-xs text-softBlack-400 underline-offset-4 transition-colors hover:text-majorelle-600 hover:underline"
              >
                Mot de passe oublié ?
              </button>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => { setMode('signIn'); setMessage(''); }}
                className="block w-full text-center text-xs text-softBlack-400 underline-offset-4 transition-colors hover:text-majorelle-600 hover:underline"
              >
                Retour à la connexion
              </button>
            )}
          </div>
        )}
          </div>
          <p className="mt-6 text-center text-[11px] text-softBlack-400">
            Accès réservé aux administrateurs SYKA.
          </p>
        </div>
      </section>
    </main>
  );
}
