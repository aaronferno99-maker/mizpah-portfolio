// Lets the professor set their own password with a single-use code issued by the site owner.
//
// Needs the migration 20261228_rate_limits.sql.
// Deploy: supabase functions deploy professor-setup
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { openRequest, readJson, visitorIp, withinLimit } from '../_shared/http.ts';

const MAX_TRIES_PER_VISITOR_PER_HOUR = 10;

Deno.serve(async (req: Request) => {
  const { early, reply } = openRequest(req);
  if (early) return early;

  const body = await readJson(req, 10_000);
  if (!body) return reply(400, { code: 'invalid' });
  const code = typeof body.code === 'string' ? body.code : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[0-9a-f]{64}$/.test(code)) return reply(403, { code: 'bad_code' });
  if (password.length < 10 || password.length > 72) return reply(400, { code: 'invalid' });

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  if (!(await withinLimit(admin, 'professor-setup', visitorIp(req), MAX_TRIES_PER_VISITOR_PER_HOUR, 3600))) {
    return reply(429, { code: 'busy' });
  }
  const fail = (step: string, detail?: string) => {
    console.error(step, detail);
    return reply(500, { code: 'failed' });
  };

  const { data: email, error: claimError } = await admin.rpc('claim_professor_setup', { code });
  if (claimError) return fail('claim', claimError.message);
  if (!email) return reply(403, { code: 'bad_code' });

  const { data: existing, error: findError } = await admin
    .from('profiles').select('id, role').eq('email', email).maybeSingle();
  if (findError) return fail('find', findError.message);

  let userId = existing?.id as string | undefined;
  if (existing && existing.role === 'professor') {
    const { error } = await admin.auth.admin.updateUserById(existing.id, { password });
    if (error) return fail('update', error.code);
  } else {
    // Someone else may have signed up with this email, so never promote an existing student account.
    if (existing) {
      const { error } = await admin.auth.admin.deleteUser(existing.id);
      if (error) return fail('delete', error.code);
    }
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) return fail('create', error.code);
    userId = data.user.id;
  }

  const { error: roleError } = await admin.from('profiles')
    .update({ role: 'professor', status: 'approved', full_name: 'Mizpah R', reviewed_at: new Date().toISOString() })
    .eq('id', userId!);
  if (roleError) return fail('role', roleError.message);
  return reply(200, { code: 'ok', email });
});
