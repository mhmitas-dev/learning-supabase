
# Authentication flows and pages

This document walks through the authentication flows in the starter template: sign-up, email confirmation, login, forgot-password, and password update. It explains what each page/component does, how Supabase is used, and how session state flows between browser and server.

## High-level concepts

- Session: After a successful sign-in, Supabase issues a session tied to HTTP cookies. Those cookies let both browser and server verify the user.
- Client vs Server Supabase clients: client-side code uses `lib/supabase/client.ts` (browser client). Server-side code (server components, API routes) uses `lib/supabase/server.ts` to read cookies per-request.
- Email OTP and reset tokens: confirmation and password reset flows use tokens (OTP/token_hash) passed via query parameters in links sent by Supabase emails.

## Pages and components involved

- `app/auth/sign-up/page.tsx` -> uses `components/sign-up-form.tsx`
- `app/auth/sign-up-success/page.tsx` -> simple success UI
- `app/auth/confirm/route.ts` -> server route to verify tokens from email links
- `app/auth/login/page.tsx` -> uses `components/login-form.tsx`
- `app/auth/forgot-password/page.tsx` -> uses `components/forgot-password-form.tsx`
- `app/auth/update-password/page.tsx` -> uses `components/update-password-form.tsx`

## Sign-up flow (email + password)

1. The user opens `app/auth/sign-up` which renders `SignUpForm` (client component).
2. `SignUpForm` calls the browser Supabase client to create an account:

```ts
// components/sign-up-form.tsx (excerpt)
const supabase = createClient();
await supabase.auth.signUp({
	email,
	password,
	options: { emailRedirectTo: `${window.location.origin}/protected` },
});
```

3. Supabase sends a confirmation email to the user (if email confirmation is enabled in your Supabase project). The email contains a link with query params such as `token_hash` and `type`.
4. The starter shows `app/auth/sign-up-success` to prompt the user to check their email.

Notes:
- `emailRedirectTo` controls where the user is sent after they confirm their email. It must be configured in your Supabase project's auth settings (redirect URLs).

## Email confirmation (`app/auth/confirm/route.ts`)

When the user clicks the email confirmation link, Supabase forwards them to a URL like `/auth/confirm?token_hash=...&type=...&next=/protected`.

This route verifies the OTP (token) on the server:

```ts
// app/auth/confirm/route.ts (excerpt)
const { searchParams } = new URL(request.url);
const token_hash = searchParams.get("token_hash");
const type = searchParams.get("type") as EmailOtpType | null;
if (token_hash && type) {
	const supabase = await createClient(); // server client
	const { error } = await supabase.auth.verifyOtp({ type, token_hash });
	if (!error) redirect(next);
	else redirect(`/auth/error?error=${error?.message}`);
}
```

Key points:
- Verification is done server-side using `lib/supabase/server.ts` so cookies and server session state are handled correctly.
- A successful verification may create a session; the route then redirects the user to `next` (or `/`).

## Login flow

1. `app/auth/login` renders `LoginForm` (client component).
2. `LoginForm` calls `supabase.auth.signInWithPassword({ email, password })`:

```ts
// components/login-form.tsx (excerpt)
const supabase = createClient();
const { error } = await supabase.auth.signInWithPassword({ email, password });
if (!error) router.push("/protected");
```

3. After success, Supabase sets auth cookies in the browser. Client-side routing can then send the user to protected UI.

Security note:
- The starter uses the publishable key in client code. Keep service_role keys only on trusted server code.

## Forgot password and update password flows

- `ForgotPasswordForm` sends a reset email using `supabase.auth.resetPasswordForEmail(email, { redirectTo })`.

```ts
// components/forgot-password-form.tsx (excerpt)
const supabase = createClient();
await supabase.auth.resetPasswordForEmail(email, {
	redirectTo: `${window.location.origin}/auth/update-password`,
});
```

- The user receives an email with a link to the `redirectTo` URL and a token. When they click it, they open `app/auth/update-password` which shows `UpdatePasswordForm`.
- `UpdatePasswordForm` uses the browser client to call `supabase.auth.updateUser({ password })`. If the token is present in the URL and the session is established by Supabase, this call updates the password and sets the session.

Important configuration:
- In Supabase dashboard, add your `redirectTo` URL (e.g., `http://localhost:3000/auth/update-password`) to Auth -> Settings -> Redirect URLs.

## Error and edge cases

- `app/auth/error/page.tsx` (not quoted here) shows a human-friendly error when verification fails.
- Common reasons for errors:
	- Tokens expired (reset/confirm links have time-limited tokens).
	- Redirect URL not whitelisted in Supabase project settings.
	- Using server client incorrectly (e.g., reusing global client) causing cookie desync.

## How sessions flow end-to-end

1. Browser client calls an auth method (signUp, signInWithPassword, verifyOtp). Supabase returns session cookies.
2. The browser stores cookies; subsequent client requests include them.
3. Server components can create a server-side Supabase client (using `lib/supabase/server.ts`) and read the same cookies via `next/headers` so server-rendered pages see the same user.
4. `lib/supabase/proxy.ts` in the repo demonstrates how to inspect claims server-side and optionally redirect unauthenticated requests.

## Practical debugging tips

- If you don't receive emails: confirm SMTP settings in Supabase dashboard and that the project's domain is allowed to send email.
- If confirm links redirect incorrectly: check `emailRedirectTo` values and Supabase redirect whitelist.
- If users are randomly logged out: ensure server clients are created per-request and that you call `supabase.auth.getClaims()` immediately after creating the server client (the proxy file warns about actions between these calls).

## Where to look in the code

- `components/sign-up-form.tsx` — how sign-up is performed client-side.
- `components/login-form.tsx` — login with password.
- `components/forgot-password-form.tsx` — request password reset.
- `components/update-password-form.tsx` — set new password using the session or token.
- `app/auth/confirm/route.ts` — server-side verification of email OTP.

## Next steps

- Read `documentation/02-supabase-client-and-configuration.md` if you haven't yet to ensure env vars and client/server differences are clear.
- Walk through a live sign-up and confirm flow in your local app (ensure `.env.local` is set and redirect URLs are configured in Supabase).
- After confirming flows work, move to Step 4 to examine database schema and policies.
