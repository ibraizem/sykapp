import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import SykaLogo from '@/components/SykaLogo';

interface AdminLoginProps {
  onSignedIn: () => void;
}

export default function AdminLogin({ onSignedIn }: AdminLoginProps) {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const result = mode === 'signIn'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({ email: email.trim(), password });

    if (result.error) {
      setMessage('Impossible de valider cet accès. Vérifiez vos informations et réessayez.');
      setBusy(false);
      return;
    }

    if (mode === 'signUp' && !result.data.session) {
      setMessage('Votre compte a été créé. Il doit maintenant être activé comme compte administrateur.');
      setBusy(false);
      return;
    }

    onSignedIn();
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-burgundy-500 px-5 py-10">
      <section className="w-full max-w-md rounded-2xl bg-ivory-50 p-7 shadow-2xl sm:p-10">
        <SykaLogo className="mx-auto h-8 text-burgundy-500" />
        <div className="mt-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-majorelle-500/10 text-majorelle-600">
            <KeyRound className="h-5 w-5" aria-hidden />
          </span>
          <p className="mt-5 text-[11px] uppercase tracking-widest2 text-wine-500">Espace privé</p>
          <h1 className="mt-2 font-display text-4xl text-burgundy-500">
            Administration <em className="font-display-italic">SYKA</em>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-softBlack-500">
            Gérez vos contacts, vos contenus et vos visuels depuis un espace protégé.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
          <label className="block">
            <span className="sr-only">Adresse e-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Adresse e-mail"
              className="w-full rounded-lg border border-stone-400 bg-ivory-100/60 px-4 py-3 text-sm text-softBlack-600 placeholder:text-softBlack-400 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/20"
            />
          </label>
          <label className="block">
            <span className="sr-only">Mot de passe</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mot de passe (8 caractères minimum)"
              className="w-full rounded-lg border border-stone-400 bg-ivory-100/60 px-4 py-3 text-sm text-softBlack-600 placeholder:text-softBlack-400 outline-none focus:border-majorelle-500 focus:ring-2 focus:ring-majorelle-500/20"
            />
          </label>

          {message && (
            <p className="rounded-lg bg-wine-500/10 px-4 py-3 text-center text-xs leading-relaxed text-wine-600">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="group flex w-full items-center justify-center gap-2 rounded-lg bg-majorelle-500 px-5 py-3.5 text-sm uppercase tracking-widest2 text-ivory-50 transition-colors hover:bg-majorelle-600 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : (
              <>
                {mode === 'signIn' ? 'Se connecter' : 'Créer un compte'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode((current) => current === 'signIn' ? 'signUp' : 'signIn');
            setMessage('');
          }}
          className="mt-6 block w-full text-center text-xs text-softBlack-400 underline-offset-4 hover:text-majorelle-600 hover:underline"
        >
          {mode === 'signIn' ? 'Créer le premier compte administrateur' : 'J’ai déjà un compte'}
        </button>
      </section>
    </main>
  );
}
