
# API routes and server actions

This file explains how the starter uses server-side code to interact with Supabase: Next.js route handlers, server components that call Supabase per-request, and a proxy helper for cookie/session synchronization.

## Key concepts

- Route handlers (`route.ts`) are server-only endpoints (HTTP handlers) that can be used for verification, webhooks, or other server logic.
- Server components (default in App Router) can perform async work on the server — here they create a per-request Supabase server client to read session/claims or query data.
- Client components run in the browser and call the browser Supabase client (`lib/supabase/client.ts`).

## Server route example: email confirmation

File: `app/auth/confirm/route.ts`

This route verifies the `token_hash` and `type` query params from email links and calls `supabase.auth.verifyOtp` on the server.

```ts
import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url);
	const token_hash = searchParams.get("token_hash");
	const type = searchParams.get("type") as EmailOtpType | null;
	const next = searchParams.get("next") ?? "/";

	if (token_hash && type) {
		const supabase = await createClient();

		const { error } = await supabase.auth.verifyOtp({
			type,
			token_hash,
		});
		if (!error) {
			redirect(next);
		} else {
			redirect(`/auth/error?error=${error?.message}`);
		}
	}

	redirect(`/auth/error?error=No token hash or type`);
}
```

Why this is server-side:
- Verification touches session state and cookies; running it on the server ensures cookies can be created/updated safely and that the server can redirect immediately after verification.

## Server components calling Supabase

Server components can import `lib/supabase/server.ts` and create a new client per request. Examples in the repo:

- `components/auth-button.tsx` — an async server component that calls `supabase.auth.getClaims()` to decide whether to show a logout button or sign-in links.
- `app/protected/page.tsx` (and `UserDetails()` inside it) — reads `supabase.auth.getClaims()` and redirects unauthenticated users.

Example from `components/auth-button.tsx`:

```tsx
import { createClient } from "@/lib/supabase/server";

export async function AuthButton() {
	const supabase = await createClient();
	const { data } = await supabase.auth.getClaims();
	const user = data?.claims;

	return user ? <div>...</div> : <div>...</div>;
}
```

Key points:
- Always create the server client inside the request's scope — do not reuse a global client.
- Call `supabase.auth.getClaims()` or `supabase.auth.getUser()` to read session/claims. `getClaims()` is optimized for claims-only checks.
- If the server component needs to redirect an unauthenticated user, use Next's `redirect()`.

## Client-side server actions and API calls

- For client-side actions that modify state (e.g., sign-out), use the browser client (`lib/supabase/client.ts`) from a `"use client"` component. Example: `components/logout-button.tsx` calls `supabase.auth.signOut()` and then routes to `/auth/login`.

```tsx
"use client";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();
await supabase.auth.signOut();
```

When to use a route handler instead:
- If you need to perform server-only actions (use service_role key, call third-party webhooks, or handle provider callbacks) implement a `route.ts` and keep secrets server-side.

## Proxy / middleware pattern (`lib/supabase/proxy.ts`)

The repository includes `lib/supabase/proxy.ts`, which demonstrates a pattern for synchronizing cookies and checking claims on each request using `NextRequest` and `NextResponse`.

Key behavior shown:
- Create a server client using the request's cookies (`request.cookies.getAll()`) so the server can inspect the current session.
- Call `supabase.auth.getClaims()` immediately to obtain the user's claims.
- If unauthenticated and the path is protected, redirect to `/auth/login`.
- Carefully copy cookies from the Supabase client into the outgoing `NextResponse` to avoid cookie desync.

Important caveats (from `proxy.ts` comments):

- Do not run code between `createServerClient` and `supabase.auth.getClaims()` that could affect cookies — this can lead to silent logout issues.
- When returning responses, preserve the cookie changes made by Supabase. If you create a brand-new `NextResponse`, copy cookies across.

## Practical examples & patterns

- Lightweight auth check in a server component:
	- Create server client -> call `getClaims()` -> if no user, `redirect('/auth/login')`.
- Verifying OTP in an email link (route handler) -> call `verifyOtp()` -> redirect.
- Logout: client-side `signOut()` then redirect to login.
- For protected API endpoints that must use service_role keys (dangerous if exposed), implement them as server route handlers and fetch the service role key from a secure env var on the server.

## Debugging tips

- If server-rendered pages show unauthenticated users unexpectedly: verify cookies are being set by Supabase and that your server client is reading the cookie store (see `lib/supabase/server.ts`).
- If redirect loops occur: check where redirects happen (route handlers, middleware, and server components) and ensure protected routes allow stable unauthenticated paths (e.g., `/auth/*`).

## Next

- With API routes and server actions documented, the next step is Step 6: document frontend components and how they integrate with the auth/data flows (`documentation/06-frontend-components-and-integration.md`).
