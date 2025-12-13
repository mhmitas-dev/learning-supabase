
# Supabase client and configuration

This document explains how the starter initializes Supabase for both browser (client) and server use, which environment variables are required, and how to use the helpers in the codebase.

## Required environment variables

- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — the anonymous (publishable) key for browser usage.

Example `.env.local` (root of the project):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIs...

# Optional: Vercel auto-sets `VERCEL_URL` during deploy
```

> Note: Keys prefixed with `NEXT_PUBLIC_` are exposed to the browser. Never put a service_role key in a public env var.

## Browser (client) Supabase: `lib/supabase/client.ts`

- Use this in React client components (files with `"use client"`).
- It initializes a browser-safe Supabase client using publishable env vars.

Code (from `lib/supabase/client.ts`):

```ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
	return createBrowserClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
	);
}
```

Usage example (client component):

```tsx
"use client";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();
await supabase.auth.signInWithPassword({ email, password });
```

## Server-side Supabase: `lib/supabase/server.ts`

- Use this inside server components or server actions where you need to read the user's session from cookies.
- Important: create a new server client per request — do NOT use a global singleton. This ensures cookie/session isolation.

Code (from `lib/supabase/server.ts`):

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
	const cookieStore = await cookies();

	return createServerClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
		{
			cookies: {
				getAll() {
					return cookieStore.getAll();
				},
				setAll(cookiesToSet) {
					try {
						cookiesToSet.forEach(({ name, value, options }) =>
							cookieStore.set(name, value, options),
						);
					} catch {
						// Some environments disallow set from server components — ignore there.
					}
				},
			},
		},
	);
}
```

Why cookies matter
- When a user authenticates, Supabase manages session cookies. Wiring Next.js' cookie store into the server client lets server-rendered code verify the same session the browser uses.

## Cookie / session sync helper: `lib/supabase/proxy.ts`

- This file demonstrates reading a request's cookies, calling `supabase.auth.getClaims()` to check the session, and optionally redirecting unauthenticated users.
- It also shows how to copy cookies from the Supabase client into the outgoing `NextResponse` to keep browser/server in sync.

Important pitfalls
- Do not execute code between creating a server client and calling `supabase.auth.getClaims()` that could modify cookies — doing so can cause silent session desync and unexpected logouts.
- Avoid placing server Supabase clients in global scope (per-request creation is required).

## Small helper: `lib/utils.ts`

- `hasEnvVars` is a convenience boolean used by tutorial UI to show setup hints when env vars are missing.

```ts
export const hasEnvVars =
	process.env.NEXT_PUBLIC_SUPABASE_URL &&
	process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
```

## Quick checklist for local development

1. Create `.env.local` with the two `NEXT_PUBLIC_` variables above.
2. Start the Next app:

```bash
npm install
npm run dev
```

3. Open `http://localhost:3000` and use the sign-up or login forms. Forms call `createClient()` from `lib/supabase/client.ts`.

## Next

- After you confirm this file is good, we can deep-dive into authentication flows (`documentation/03-authentication-flows.md`) and trace a sign-up -> email confirm -> protected route flow step-by-step.
