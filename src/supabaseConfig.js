// The anon key is meant to be public. Access is controlled by the database's row-level security.
export const SUPABASE_URL = 'https://bygqvbxgsjdnjxxzlscv.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ5Z3F2Ynhnc2pkbmp4eHpsc2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwODg2ODAsImV4cCI6MjExMjY2NDY4MH0.h2bQYEpdZf_03_zfxc4kc2-X-c4QlirvW-p3jPqDmxM';

// Site key of the Cloudflare Turnstile widget (public by design). Empty turns Turnstile off. Add it
// here and publish the site BEFORE turning on CAPTCHA protection in Supabase, or nobody can sign in.
export const TURNSTILE_SITE_KEY = '0x4AAAAAAHGMZ6Ijj4Ec3-Sk';
