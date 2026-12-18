# WhatsApp Business Cloud API Webhook (Supabase Edge Function)

This Edge Function handles incoming WhatsApp messages via Meta's WhatsApp Business Cloud API and replies automatically (using built-in UGC-NET / Portal / Research rules, or Gemini AI if `GEMINI_API_KEY` is set).

## 1. Set Secrets in Supabase
```bash
supabase secrets set WHATSAPP_VERIFY_TOKEN="your_verify_token"
supabase secrets set WHATSAPP_ACCESS_TOKEN="your_meta_permanent_or_temp_token"
supabase secrets set WHATSAPP_PHONE_NUMBER_ID="your_meta_phone_number_id"
# Optional AI replies:
supabase secrets set GEMINI_API_KEY="your_gemini_api_key"
```

## 2. Deploy the Function
```bash
supabase functions deploy whatsapp-bot --no-verify-jwt
```

## 3. Connect in Meta Developer Dashboard
1. Open your Meta App -> **WhatsApp -> Configuration -> Webhook**.
2. Set **Callback URL** to:
   `https://<your-supabase-project-ref>.supabase.co/functions/v1/whatsapp-bot`
3. Set **Verify Token** to the same `WHATSAPP_VERIFY_TOKEN` value.
4. Subscribe to the **`messages`** webhook field.
