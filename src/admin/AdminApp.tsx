import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import AdminDashboard from '@/admin/AdminDashboard';
import AdminLogin from '@/admin/AdminLogin';

export default function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminAccess, setAdminAccess] = useState<boolean | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [retryAccess, setRetryAccess] = useState(0);

  useEffect(() => {
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (active) {
        setSession(nextSession);
        setAuthError(null);
        if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (active) {
        if (error) setAuthError(error.message);
        setSession(data.session);
        setLoading(false);
      }
    }).catch((error: unknown) => {
      if (active) {
        setAuthError(error instanceof Error ? error.message : 'Impossible de vérifier la session.');
        setLoading(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setAdminAccess(null);
    setAccessError(null);
    if (!session) return () => { active = false; };

    void (async () => {
      try {
        const { data, error } = await supabase
          .from('admin_users')
          .select('user_id')
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (!active) return;
        if (error) {
          setAccessError(error.message);
          setAdminAccess(false);
          return;
        }
        setAdminAccess(Boolean(data));
      } catch (error) {
        if (!active) return;
        setAccessError(error instanceof Error ? error.message : 'Impossible de vérifier les droits administrateur.');
        setAdminAccess(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [session, retryAccess]);

  async function signOut() {
    setSignOutError(null);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setSignOutError(error.message);
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Impossible de fermer la session.');
    }
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-burgundy-500 text-ivory-100">Chargement…</div>;
  }

  if (recoveryMode) {
    return <AdminLogin recoveryMode onPasswordUpdated={() => setRecoveryMode(false)} />;
  }
  if (authError && !session) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-burgundy-500 px-5 text-ivory-100">
        <p role="alert">Impossible de vérifier la session : {authError}</p>
        <button type="button" onClick={() => window.location.reload()} className="underline">Réessayer</button>
      </main>
    );
  }
  if (!session) return <AdminLogin recoveryMode={false} onPasswordUpdated={() => setRecoveryMode(false)} />;
  if (adminAccess === null) {
    return <div className="flex min-h-screen items-center justify-center bg-burgundy-500 text-ivory-100">Vérification des droits…</div>;
  }
  if (accessError) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-burgundy-500 px-5 text-ivory-100">
        <p role="alert">La vérification des droits a échoué : {accessError}</p>
        {signOutError && <p role="alert">Déconnexion impossible : {signOutError}</p>}
        <div className="flex gap-4">
          <button type="button" onClick={() => setRetryAccess((value) => value + 1)} className="underline">Réessayer</button>
          <button type="button" onClick={() => void signOut()} className="underline">Se déconnecter</button>
        </div>
      </main>
    );
  }
  if (!adminAccess) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-burgundy-500 px-5 text-center text-ivory-100">
        <h1 className="font-display text-3xl">Accès non activé</h1>
        <p>Ce compte n’a pas encore été autorisé à accéder à l’administration.</p>
        {signOutError && <p role="alert">Déconnexion impossible : {signOutError}</p>}
        <button type="button" onClick={() => void signOut()} className="underline">Se déconnecter</button>
      </main>
    );
  }
  return <AdminDashboard session={session} />;
}
