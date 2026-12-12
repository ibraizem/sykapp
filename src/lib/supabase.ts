import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY must be configured.');
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey);

export interface ContactPayload {
  first_name: string;
  email: string;
  phone: string | null;
  marketing_consent: boolean;
}

export async function saveContact(payload: ContactPayload): Promise<void> {
  const { error } = await supabase.from('contacts').insert({
    first_name: payload.first_name.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone && payload.phone.trim() !== '' ? payload.phone.trim() : null,
    marketing_consent: payload.marketing_consent,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function recordQrScan(): Promise<void> {
  const { error } = await supabase
    .from('qr_scan_events')
    .insert({ campaign: 'qr_thankyou_card' });
  if (error) throw new Error(error.message);
}
