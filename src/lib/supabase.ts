import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabaseReady = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = supabaseReady
  ? createClient<Database>(supabaseUrl, supabasePublishableKey)
  : null;
