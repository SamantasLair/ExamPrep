import { createClient } from "@supabase/supabase-js";
import { mockSupabaseClient } from "./mockSupabase";
import { localDbClient } from "./localDb/client";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const dataMode = (process.env.NEXT_PUBLIC_DATA_MODE || '').toLowerCase();
export const isLocalLanMode = dataMode === 'local' || dataMode === 'lan';

export const isMockMode =
  !isLocalLanMode &&
  (dataMode === 'mock' ||
    process.env.NEXT_PUBLIC_USE_MOCK === 'true' ||
    !supabaseUrl ||
    !supabaseAnonKey ||
    supabaseUrl.includes('placeholder') ||
    supabaseUrl.includes('dummy'));

export const supabase = isLocalLanMode
  ? (localDbClient as unknown as ReturnType<typeof createClient>)
  : isMockMode
  ? (mockSupabaseClient as unknown as ReturnType<typeof createClient>)
  : createClient(supabaseUrl, supabaseAnonKey);
