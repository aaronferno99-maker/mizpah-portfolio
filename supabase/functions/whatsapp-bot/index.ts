// Supabase Edge Function: Automated WhatsApp Business Cloud API Webhook Bot for mizpah360.in
// Deploy: supabase functions deploy whatsapp-bot --no-verify-jwt

const VERIFY_TOKEN = Deno.env.get('WHATSAPP_VERIFY_TOKEN') || 'mizpah360_verify_token';
const ACCESS_TOKEN = Deno.env.get('WHATSAPP_ACCESS_TOKEN') || '';
const PHONE_NUMBER_ID = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID') || '';
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') || '';

function buildRuleReply(text: string): string {
  const q = text.trim().toLowerCase();

  if (q === '1' || /net|set|coach|jrf|paper\s*[12]|class/.test(q)) {
    return (
      `*UGC-NET & SET English Coaching — Mizpah R*\n` +
      `4× UGC-NET (incl. JRF, 99.35%ile) • Manonmaniam Sundaranar University\n\n` +
      `Included in the Student Portal (https://mizpah360.in/):\n` +
      `• Paper 1 & Paper 2 Quizzes (20, 50, 100 & 150 Marks)\n` +
      `• 150-Mark Diagnostic Pre-Test & 6-Month Tracker\n` +
      `• Daily Quiz Schedule & 3D Revision Flashcards\n\n` +
      `Reply with your name & target exam to join!`
    );
  }

  if (q === '2' || /portal|login|timetable|quiz|pre-?test|flashcard/.test(q)) {
    return (
      `*Student Portal & Quiz Schedule Access*\n` +
      `1. Visit https://mizpah360.in/ and click *Student Portal*.\n` +
      `2. Register with your name & email.\n` +
      `3. Once approved by Mizpah R, check the *Timetable* tab for daily quizzes & materials.\n\n` +
      `If you just registered, reply with your registered email for quick approval.`
    );
  }

  if (q === '3' || /cv|resume|research|publicat|scopus|routledge/.test(q)) {
    return (
      `*Research, Publications & CV*\n` +
      `Mizpah R is a UGC Senior Research Fellow with Routledge (Scopus-indexed) and UGC-CARE publications.\n` +
      `• Browse Portfolio & Research: https://mizpah360.in/\n` +
      `• Click *Request CV* on the Portfolio page to receive the full Curriculum Vitae.`
    );
  }

  return (
    `Hello! Welcome to *Mizpah R's Academic & UGC-NET Assistant* (mizpah360.in).\n\n` +
    `Reply with a number or keyword:\n` +
    `*1* — UGC-NET & SET English Coaching\n` +
    `*2* — Student Portal, Login & Timetable\n` +
    `*3* — Research, Publications & CV Request\n\n` +
    `Or type your question directly!`
  );
}

async function generateReply(userText: string): Promise<string> {
  if (!GEMINI_API_KEY) {
    return buildRuleReply(userText);
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text:
                    `You are the official Academic Marketing & Admissions WhatsApp Advisor for Mizpah R (UGC Senior Research Fellow, 4x UGC-NET incl. JRF 99.35%ile, Routledge & UGC-CARE published scholar, Manonmaniam Sundaranar University, website: https://mizpah360.in/). ` +
                    `Highlight Mizpah R's credentials, 20/50/100/150-mark quizzes, 150-mark Diagnostic Pre-Test & 6-month tracker, and 1:1 research mentoring. ` +
                    `Keep replies concise (under 600 chars), persuasive, warm, and invite them to enroll at https://mizpah360.in/.\n\nUser message: ${userText}`,
                },
              ],
            },
          ],
        }),
      }
    );
    const data = await res.json();
    const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return aiText || buildRuleReply(userText);
  } catch {
    return buildRuleReply(userText);
  }
}

async function sendWhatsAppReply(to: string, body: string) {
  if (!ACCESS_TOKEN || !PHONE_NUMBER_ID) return;
  await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body },
    }),
  });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  // Meta Webhook Verification (GET)
  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      return new Response(challenge || '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }

  // Incoming WhatsApp Message (POST)
  if (req.method === 'POST') {
    try {
      const payload = await req.json();
      const entry = payload?.entry?.[0];
      const change = entry?.changes?.[0];
      const msg = change?.value?.messages?.[0];

      if (msg?.from && msg?.type === 'text' && msg?.text?.body) {
        const reply = await generateReply(msg.text.body);
        await sendWhatsAppReply(msg.from, reply);
      }

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      return new Response(JSON.stringify({ ok: false }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  return new Response('Method Not Allowed', { status: 405 });
});
