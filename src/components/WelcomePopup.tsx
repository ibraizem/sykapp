import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { saveContact } from '@/lib/supabase';
import { POPUP_TEXT } from '@/content/site';
import { useSiteSettings } from '@/content/SiteSettingsContext';

interface WelcomePopupProps {
  onComplete: (info: { firstName: string | null; marketingConsent: boolean }) => void;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function WelcomePopup({ onComplete }: WelcomePopupProps) {
  const { settings } = useSiteSettings();
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (firstName.trim().length < 1) next.firstName = POPUP_TEXT.errors.firstName;
    if (!emailPattern.test(email.trim())) next.email = POPUP_TEXT.errors.email;
    const trimmedPhone = phone.trim();
    if (trimmedPhone !== '' && !/^[+\d][\d\s().-]{5,24}$/.test(trimmedPhone)) {
      next.phone = POPUP_TEXT.errors.phone;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await saveContact({
        first_name: firstName,
        email,
        phone: phone.trim() !== '' ? phone : null,
        marketing_consent: consent,
      });
      onComplete({ firstName: firstName.trim(), marketingConsent: consent });
    } catch {
      setErrors({ generic: POPUP_TEXT.errors.generic });
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-burgundy-500/70 p-4 backdrop-blur-sm">
      <div className="animate-pop-in relative my-auto w-full max-w-md rounded-2xl bg-ivory-50 shadow-2xl">
        <div className="h-24 rounded-t-2xl bg-[url('/bague-editoriale.webp')] bg-cover bg-center">
          <div className="h-full w-full rounded-t-2xl bg-ivory-100/70" />
        </div>

        <div className="px-6 pb-8 sm:px-8">
          <div className="-mt-10 mb-4 flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-camel-500/50 bg-ivory-50 shadow-md">
              <span className="font-display text-3xl italic text-burgundy-500">S</span>
            </div>
          </div>

          <h1 className="text-center font-display text-3xl leading-tight text-burgundy-500 sm:text-4xl">
            {settings.popup.titleBefore}
            <em className="font-display-italic">{settings.popup.titleItalic}</em>
            {settings.popup.titleAfter}
          </h1>

          <p className="mx-auto mt-3 max-w-sm text-center text-sm leading-relaxed text-softBlack-500">
            {settings.popup.paragraph}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="popup-firstname" className="sr-only">
                {POPUP_TEXT.fields.firstName}
              </label>
              <input
                id="popup-firstname"
                type="text"
                autoComplete="given-name"
                placeholder={POPUP_TEXT.fields.firstName}
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                className="w-full rounded-lg border border-stone-400 bg-ivory-100/60 px-4 py-3 text-sm text-softBlack-600 placeholder:text-softBlack-400 focus:border-majorelle-500 focus:outline-none focus:ring-2 focus:ring-majorelle-500/30"
              />
              {errors.firstName && (
                <p className="mt-1 text-xs text-wine-600">{errors.firstName}</p>
              )}
            </div>

            <div>
              <label htmlFor="popup-email" className="sr-only">
                {POPUP_TEXT.fields.email}
              </label>
              <input
                id="popup-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder={POPUP_TEXT.fields.email}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-stone-400 bg-ivory-100/60 px-4 py-3 text-sm text-softBlack-600 placeholder:text-softBlack-400 focus:border-majorelle-500 focus:outline-none focus:ring-2 focus:ring-majorelle-500/30"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-wine-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="popup-phone" className="sr-only">
                {POPUP_TEXT.fields.phone}
              </label>
              <input
                id="popup-phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder={POPUP_TEXT.fields.phone}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-lg border border-stone-400 bg-ivory-100/60 px-4 py-3 text-sm text-softBlack-600 placeholder:text-softBlack-400 focus:border-majorelle-500 focus:outline-none focus:ring-2 focus:ring-majorelle-500/30"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-wine-600">{errors.phone}</p>
              )}
            </div>

            <label
              htmlFor="popup-consent"
              className="flex cursor-pointer items-start gap-3 rounded-lg bg-ivory-100/60 p-3"
            >
              <input
                id="popup-consent"
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer appearance-none rounded border border-stone-400 bg-ivory-50 checked:border-majorelle-500 checked:bg-majorelle-500 focus:outline-none focus:ring-2 focus:ring-majorelle-500/30"
              />
              <span className="text-xs leading-relaxed text-softBlack-500">
                {settings.popup.consentLabel}
                <span className="mt-1 block text-[11px] text-softBlack-400">
                  {settings.popup.consentHint}
                </span>
              </span>
            </label>

            {errors.generic && (
              <p className="rounded-lg bg-wine-500/10 px-4 py-3 text-center text-xs text-wine-600">
                {errors.generic}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-majorelle-500 px-6 py-3.5 text-sm uppercase tracking-widest2 text-ivory-50 transition-colors hover:bg-majorelle-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <>
                  {settings.popup.submitLabel}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </>
              )}
            </button>

          </form>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-widest2 text-softBlack-400">
            <Check className="h-3 w-3 text-camel-600" aria-hidden />
            Vos données restent chez SYKA
          </p>
        </div>
      </div>
    </div>
  );
}
