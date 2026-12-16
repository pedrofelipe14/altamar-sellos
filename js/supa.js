import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configurado = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supa = configurado ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

// Tira el error de Supabase con un mensaje entendible.
export function ok({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}
