
# Deployment and environment management

This document explains how to prepare and deploy the starter app, what environment variables are required, and common deployment targets (Vercel). It also covers Supabase-specific settings you must configure (redirect URLs, SMTP for emails, and service keys).

## Required environment variables

- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL (exposed to browser).
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — anonymous/publishable key (exposed to browser).

Server-only (do not expose these to the browser):
- `SUPABASE_SERVICE_ROLE_KEY` (optional) — service role key for server-only admin tasks. Keep in a server-only env var and never prefix with `NEXT_PUBLIC_`.

Other envs used by the starter:
- `VERCEL_URL` — automatically set by Vercel in production; used in `app/layout.tsx` to derive metadata base.

Local `.env.local` example

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=public-anon-key
# Optional, server only:
SUPABASE_SERVICE_ROLE_KEY=service-role-key
```

## Configure Supabase project settings

- Auth redirect URLs: In Supabase dashboard → Authentication → Settings → Redirect URLs, add the URLs used in emails and OAuth callbacks, for example:
	- `http://localhost:3000/auth/update-password`
	- `http://localhost:3000/auth/confirm`
	- `https://your-production-domain.com/auth/update-password`

- SMTP/email: If you want real confirmation/reset emails, configure SMTP under Authentication → Settings → Email in the Supabase dashboard.

## Local development

1. Create `.env.local` with the `NEXT_PUBLIC_` variables shown above.
2. Install and run:

```bash
npm install
npm run dev
```

3. Visit `http://localhost:3000` and test sign-up/login flows.

## Deploying to Vercel (recommended)

1. Push your branch to GitHub (or Git provider).
2. Import the project into Vercel and set environment variables in the Vercel dashboard:
	 - `NEXT_PUBLIC_SUPABASE_URL`
	 - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
	 - `SUPABASE_SERVICE_ROLE_KEY` (Environment: Production, Protected/Secret)

3. Add the production domain(s) to Supabase redirect URLs (see above).

Vercel build command (default):

```bash
npm run build
```

Vercel will set `VERCEL_URL` automatically, which this starter uses to set `metadataBase` in `app/layout.tsx`.

## Secrets and server-only keys

- Never set service role keys as `NEXT_PUBLIC_` env vars. Only store them in the server environment (Vercel Secrets, other host secret storage).
- Use server route handlers (e.g., `route.ts`) if you need to use service_role key functionality — keep that key on the server only.

## Production considerations

- HTTPS: Ensure your production domain uses HTTPS (Vercel provides this automatically).
- Database migrations: Use the Supabase SQL editor or the `supabase` CLI to manage schema changes. Keep migrations in source control when possible.
- Backups and monitoring: Configure backups in Supabase and enable project alerts as needed.

## Quick checklist before deploying

- [ ] Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your host's env settings.
- [ ] Add any server-only keys (service role) as protected secrets, not public vars.
- [ ] Whitelist redirect URLs in Supabase Auth settings for any email or OAuth flows used by the app.
- [ ] Configure SMTP if you want real emails in production.

## Useful commands (local)

```bash
# install deps
npm install

# run dev
npm run dev

# build for production
npm run build

# run production server (if using next start)
npm run start
```

## Next

- You're done with the guided documentation series. If you want, I can:
	- Run the app locally and validate an auth flow, or
	- Create a short README.md summarizing setup + deploy steps, or
	- Help you commit these documentation updates and open a PR.
