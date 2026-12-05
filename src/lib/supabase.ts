import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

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
