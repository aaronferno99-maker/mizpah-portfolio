// Creates a student account in the 'pending' state. The professor approves it in the LMS,
// so no confirmation email is sent. Role and status are set by the database, never from here.
//
// Needs the migrations 20261228_rate_limits.sql and 20261229_student_gender.sql.
// Checks the visitor with Cloudflare Turnstile once the secret TURNSTILE_SECRET_KEY is set.
// Deploy: supabase functions deploy student-signup
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { openRequest, passedHumanCheck, readJson, visitorIp, withinLimit } from '../_shared/http.ts';

const GENDERS = ['female', 'male', 'other', 'undisclosed'];
const MAX_SIGNUPS_PER_HOUR = 100;
// A whole class may share one college connection, so this is not set too low
const MAX_TRIES_PER_VISITOR_PER_HOUR = 20;

Deno.serve(async (req: Request) => {
  const { early, reply } = openRequest(req);
  if (early) return early;

  const body = await readJson(req, 10_000);
  if (!body) return reply(400, { code: 'invalid' });
  const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '');
  const name = text('name');
  const district = text('district');
  const gender = text('gender');
  const email = text('email').toLowerCase();
  const phone = text('phone').replace(/\D/g, '').slice(-10);
  const password = typeof body.password === 'string' ? body.password : '';

  if (
    !name || name.length > 100 ||
    !district || district.length > 60 ||
    // Missing from pages opened before the question was added; the portal asks those students later
    (gender && !GENDERS.includes(gender)) ||
    !/^[6-9][0-9]{9}$/.test(phone) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    password.length < 8 || password.length > 72
  ) {
    return reply(400, { code: 'invalid' });
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  if (!(await withinLimit(admin, 'signup', visitorIp(req), MAX_TRIES_PER_VISITOR_PER_HOUR, 3600))) {
    return reply(429, { code: 'busy' });
  }
  if (!(await passedHumanCheck(body.captchaToken, visitorIp(req)))) {
    return reply(403, { code: 'human_check' });
  }

  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const { count, error: countError } = await admin
    .from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', hourAgo);
  if (countError) {
    console.error('count failed', countError.message);
    return reply(500, { code: 'failed' });
  }
  if ((count ?? 0) >= MAX_SIGNUPS_PER_HOUR) return reply(429, { code: 'busy' });

  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name, phone, district, gender },
  });
  if (error) {
    if (error.code === 'email_exists') return reply(409, { code: 'email_exists' });
    if (error.code === 'weak_password') return reply(400, { code: 'weak_password' });
    console.error('createUser failed', error.code);
    return reply(500, { code: 'failed' });
  }
  return reply(201, { code: 'pending' });
});
