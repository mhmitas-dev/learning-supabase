
# Session handling and protected routes

This document explains how sessions are created, stored, and validated in the starter, plus patterns for protecting routes and server-rendered pages.

## Where session logic lives

- Browser (client) side: `lib/supabase/client.ts` — client components call `supabase.auth.signInWithPassword`, `signUp`, `signOut`, etc. These calls cause Supabase to set session cookies in the browser.
- Server side: `lib/supabase/server.ts` — server components and route handlers create a per-request Supabase client wired to Next's cookie store so the server sees the same session.
- Proxy/middleware helper: `lib/supabase/proxy.ts` — demonstrates syncing cookies and checking claims on each request (optional pattern).

## How a session is created and persisted

1. User signs in from a client component (e.g., `LoginForm` calls `supabase.auth.signInWithPassword`).
2. Supabase responds and sets session cookies (access and refresh tokens) in the browser.
3. Subsequent requests (browser requests to your app) include those cookies. Server components can read them via `next/headers`.
4. Server-side code must create a new `createServerClient(...)` per request and pass the cookie store so Supabase can validate the session.

Example server client (from `lib/supabase/server.ts`):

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
				getAll() { return cookieStore.getAll(); },
				setAll(cookiesToSet) {
					try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
					catch { /* ignore in some environments */ }
				},
			},
		},
	);
}
```

## Checking the session server-side

- `supabase.auth.getClaims()` — lightweight check that returns claims from the session token. Good for quickly checking whether a user is signed in.
- `supabase.auth.getUser()` — fetches full user object; slightly heavier.

Example usage in a server component to redirect unauthenticated users (from `app/protected/page.tsx`):

```ts
const supabase = await createClient();
const { data, error } = await supabase.auth.getClaims();
if (error || !data?.claims) redirect('/auth/login');
```

## Protecting routes and pages

Patterns to protect content:

- Server-component redirect: In a server component for a protected page, create a server client, call `getClaims()` and call Next's `redirect()` if no user.
- Middleware/proxy: Use a request-level helper (like `lib/supabase/proxy.ts`) to run on every request, check claims, and redirect before the route handler runs.
- Route handlers: Protect API routes by creating a server client per request and validating the session or checking `auth.uid()` in DB queries.

Example layout that uses an async server component to show the authenticated UI (`app/protected/layout.tsx`):

```tsx
import { Suspense } from 'react';
import { AuthButton } from '@/components/auth-button'; // async server component

export default function ProtectedLayout({ children }) {
	return (
		<main>
			<nav>
				<Suspense>
					<AuthButton />
				</Suspense>
			</nav>
			{children}
		</main>
	);
}
```

`AuthButton` internally creates a server client and calls `getClaims()` to determine whether to render the user's email and a logout button or sign-in links.

## Common pitfalls and how to avoid them

- Reusing a server client globally: always create a new server client per request to avoid cookie/session leakage.
- Running code between client creation and `getClaims()`: the repo warns that doing so may cause cookie desync — call `getClaims()` immediately after creating the server client when using patterns that sync cookies.
- Missing redirect URLs: ensure any `emailRedirectTo` or reset `redirectTo` used in auth flows is whitelisted in Supabase Auth settings.

## Logout flow

- Client call: `supabase.auth.signOut()` removes session cookies. After sign-out, client UI should redirect to a public route (e.g., `/auth/login`). Example: `components/logout-button.tsx`.

```tsx
const supabase = createClient();
await supabase.auth.signOut();
router.push('/auth/login');
```

## Testing and debugging sessions

- Inspect cookies in the browser devtools to confirm `sb-access-token` and `sb-refresh-token` (or similar) are present.
- Use server logs or simple server components that call `getClaims()` to print claims and validate server-side recognition.
- If users are randomly logged out, verify server client creation and cookie copying in any proxy/middleware logic.

## Recommended patterns

- Keep auth checks server-side for protected pages, then render server or client components based on that state.
- Use `Suspense` and small server components (like `AuthButton`) to avoid duplicating auth logic across pages.
- Store non-sensitive profile data in a `profiles` table and protect it with RLS (see Step 4).

## Next

- With sessions and protected routes documented, the final step is Step 8: deployment and environment management (`documentation/08-deployment-and-environment-management.md`).
