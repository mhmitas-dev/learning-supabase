
# Project overview & structure

This document explains the high-level architecture of the Next.js + Supabase starter template and points you to the most important files to inspect while learning the project.

## Purpose

- Give a small, working Next.js app pre-wired with Supabase authentication and simple UI primitives.
- Demonstrate how to use Supabase both client-side (browser) and server-side (Next.js server components / middleware-like proxy).
- Provide pages and components for common auth flows so you can trace end-to-end behavior.

## Quick repo map (where to look)

- `app/` — Next.js App Router code: Root `layout.tsx`, route and page components, auth pages under `app/auth/`, and the protected sample under `app/protected/`.
- `components/` — Client components and UI primitives used across pages (forms, buttons, tutorial steps).
- `components/ui/` — Small design-system primitives (Button, Card, Input, Label).
- `lib/supabase/` — Supabase helpers: browser client, server client, and a proxy helper used to sync cookies and sessions.
- `lib/utils.ts` — Small helpers (e.g. `cn` and `hasEnvVars`).
- `documentation/` — Learning artifacts (this folder).

## How the App is organized (app router basics)

- `app/layout.tsx` provides the global HTML document and theme provider. It wraps all pages and imports global CSS.
- Page components like `app/page.tsx` are server components by default and import client components (e.g. auth buttons) where needed.
- Routes under `app/auth/*` implement the sign-up, login, forgot-password, confirm flows.
- `app/protected/` is an example of a route that should only be reachable by authenticated users.

## Key files and what they do (with code snippets)

### 1) `lib/supabase/client.ts` — browser-side Supabase client

This is used from client components (React `"use client"`) to call Supabase auth and database APIs from the browser.

```ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
	return createBrowserClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
	);
}
```

Notes:
- Uses `NEXT_PUBLIC_` environment variables so the client can safely initialize in the browser.
- Call `createClient()` inside client components (e.g. your login/sign-up forms).

### 2) `lib/supabase/server.ts` — server-side Supabase client (per-request)

Used inside server components and server actions to access Supabase using the request's cookies so sessions remain consistent.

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
						// Can be ignored if called from a Server Component in some environments
					}
				},
			},
		},
	);
}
```

Notes:
- Create a new server client per request; do not reuse a global client.
- This client wires the Next.js cookie store into Supabase so the server can read the user's session.

### 3) `lib/supabase/proxy.ts` — session sync + simple auth redirect logic

This helper shows how to create a server-side Supabase client from a `NextRequest`, inspect the user's claims, and optionally redirect unauthenticated users to the login page.

```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";

export async function updateSession(request: NextRequest) {
	let supabaseResponse = NextResponse.next({
		request,
	});

	if (!hasEnvVars) return supabaseResponse;

	const supabase = createServerClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
		{
			cookies: {
				getAll() { return request.cookies.getAll(); },
				setAll(cookiesToSet) { /* copy cookies into supabaseResponse */ },
			},
		},
	);

	const { data } = await supabase.auth.getClaims();
	const user = data?.claims;

	if (!user && !request.nextUrl.pathname.startsWith("/auth") && request.nextUrl.pathname !== "/") {
		const url = request.nextUrl.clone();
		url.pathname = "/auth/login";
		return NextResponse.redirect(url);
	}

	return supabaseResponse;
}
```

Notes:
- The comments in the proxy file highlight a very important pitfall: do not run code between creating the server client and calling `getClaims()` that could affect cookie sync — otherwise users may be logged out unexpectedly.

### 4) `app/layout.tsx` — root layout & providers

This file sets global CSS and the theme provider used across the app.

```tsx
import "./globals.css";
import { ThemeProvider } from "next-themes";

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body>
				<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
					{children}
				</ThemeProvider>
			</body>
		</html>
	);
}
```

### 5) Example client components: sign-up and login forms

- `components/sign-up-form.tsx` and `components/login-form.tsx` are client components (`"use client"`) that call `createClient()` from `lib/supabase/client.ts` to run `supabase.auth.signUp` and `supabase.auth.signInWithPassword`.

Example excerpt from `components/sign-up-form.tsx`:

```tsx
"use client";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

// Example call
await supabase.auth.signUp({
	email,
	password,
	options: { emailRedirectTo: `${window.location.origin}/protected` },
});
```

And from `components/login-form.tsx`:

```tsx
"use client";
import { createClient } from "@/lib/supabase/client";

await supabase.auth.signInWithPassword({ email, password });
```

## Where session state lives and how it flows

- When a user signs in from the browser, Supabase sets authentication cookies in the browser. The browser client uses these cookies for subsequent requests.
- Server-side, `lib/supabase/server.ts` wires Next.js cookies into the server client so server-rendered pages and server actions can verify the session.
- `lib/supabase/proxy.ts` demonstrates how to inspect claims on the server and redirect unauthenticated users.

## Common places to inspect when learning the flow

- Start at `app/page.tsx` — this is the app entry page and shows how UI components are composed.
- Inspect `components/login-form.tsx` and `components/sign-up-form.tsx` to see concrete uses of `createClient()` and auth calls.
- Read `lib/supabase/server.ts` and `lib/supabase/proxy.ts` to understand server-side session handling.

## Next steps (recommended learning order)

1. Read this file and then open `components/sign-up-form.tsx` and `components/login-form.tsx` to trace a complete sign-up and login flow from the browser to Supabase.
2. Open `lib/supabase/server.ts` and confirm how the cookie store is passed into the server client.
3. Inspect `app/protected/layout.tsx` to see how protected routes are enforced (redirects, server checks).
4. Move to Step 2: `documentation/02-supabase-client-and-configuration.md` to deep-dive into environment variables and client/server differences.

---

File updated for Step 1: Project overview and structure.
