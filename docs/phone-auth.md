# Phone auth (SMS OTP)

End users can sign in with a one-time code sent by SMS, or with a phone number
and password. The API matches Supabase (GoTrue), so `supabase-js` calls such as
`signInWithOtp({ phone })`, `verifyOtp({ phone, token, type: 'sms' })` and
`updateUser({ phone })` work unchanged.

## Turning it on

Project → Authentication → Settings → **Phone (SMS)**:

| Setting | Meaning |
|---|---|
| Enable phone sign-in | Off by default. Every phone endpoint returns 403 until it is on. |
| Code lifetime | Minutes an SMS code stays valid (default 10). |
| SMS provider | **Platform default** (the `TWILIO_*` env vars on the auth service), **Twilio** (per-project account), **2Factor** (per-project 2Factor.in account), or **Webhook**. |
| Message template | Must contain `{{code}}` (Supabase's `{{ .Code }}` also works). |
| Test numbers | `+919999999999=123456, …` — no SMS is sent to these; the fixed code signs in (app-store review, CI). |

**Log only** never sends (the message is logged / kept in the dev mailbox) —
use it for development and test projects once the platform has real SMS
credentials.

Platform defaults (env on the auth service, used when a project sets nothing):
`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_MESSAGING_SERVICE_SID` (or
`TWILIO_FROM`), `SMS_TEMPLATE`, `SMS_OTP_EXPIRY_MINUTES`, and
`SMS_TEST_OTP` (test numbers for every project).

Secrets (Twilio auth token, 2Factor API key, webhook signing secret) are masked when read back;
sending the mask unchanged keeps the stored value.

### 2Factor provider (India)

Set the **2Factor API key** and, optionally, the **OTP template name** you had
approved in 2Factor (DLT). AapStack makes and checks the 6-digit code itself and
asks 2Factor to deliver it (`GET https://2factor.in/API/V1/{key}/SMS/{phone}/{code}/{template}`).
The SMS text comes from the 2Factor template, so the message template setting
is not used with this provider. Numbers are sent with their country code and
without the `+` (`919876543210`). The API key is sealed in the vault and masked
when read back.

### Webhook provider (MSG91, Gupshup, AWS SNS, WhatsApp, ...)

For each code the auth service POSTs:

```json
{ "type": "sms_otp", "project_id": "…", "to": "+919876543210", "body": "Your verification code is 123456", "code": "123456" }
```

with `x-odb-signature: sha256=<HMAC-SHA256 of the raw body with the signing secret>`.
Return any 2xx once the message is accepted. Private / internal addresses are
refused (set `WEBHOOK_ALLOW_PRIVATE=true` on the auth service to allow them, for
example an adapter on the same Docker network).

## API

All under `/auth/v1/:projectId`, with the project's `apikey` header.

| Call | Body | Result |
|---|---|---|
| `POST /otp` | `{ phone, create_user?, data? }` | Sends a code. Same response whether or not the number exists. |
| `POST /verify` | `{ type: "sms", phone, token }` | Session (access + refresh token). Marks the number verified. |
| `POST /signup` | `{ phone, password, data? }` | User with `session: null`; confirm with `POST /verify type=sms`. |
| `POST /token?grant_type=password` | `{ phone, password }` | Session. 403 until the number is confirmed. |
| `PUT /user` (signed in) | `{ phone }` | Sends a code to the new number; returns `new_phone`. |
| `POST /verify` | `{ type: "phone_change", phone, token }` | Applies the new number. |

Numbers are normalised to E.164 (`+919876543210`); spaces, dashes, brackets and
a leading `00` are accepted on input. Set `SMS_DEFAULT_COUNTRY_CODE` (e.g. `91`)
so numbers typed without one — `9876543210`, `09876543210` — get it; without it
a missing country code is not guessed and the digits are read as international
(`9640052272` would become +964…, an Iraqi number).

## Abuse protection

- 5 codes per number per hour and 20 per client IP per hour (SMS pumping / toll fraud).
- 5 wrong guesses invalidate a code; only the newest code for a number is valid.
- Password logins by phone share the per-identifier lockout with email logins.
- With MFA enrolled, changing the phone number needs an `aal2` session.

## Development

With `AUTH_DEV_MAILBOX=true`, messages are also captured and readable at
`GET /auth/v1/:projectId/_dev/sms?phone=+91…` (never enable in production).
Without a provider or the dev mailbox, phone endpoints return 501.
