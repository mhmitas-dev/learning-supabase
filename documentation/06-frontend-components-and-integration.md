
# Frontend components and integration

This document explains how the UI is organized, which components are client vs server, how they call Supabase, and recommended patterns for forms, state, and data fetching in the starter.

## Component layout (where to look)

- `components/` — top-level components used by pages (auth forms, buttons, tutorial pieces).
- `components/ui/` — small UI primitives (Button, Card, Input, Label) used to compose forms and pages.
- `app/` pages — composed from server components and client components.

## Client vs Server components

- Server components (default in App Router) run on the server and can await data directly. Example: `components/auth-button.tsx` (async) reads server-side session claims.
- Client components run in the browser and must declare `"use client"`. They handle interactivity, form state, and call the browser Supabase client from `lib/supabase/client.ts`.

Why this separation matters
- Server components avoid sending sensitive secrets to the browser and can render UI based on server session state.
- Client components handle user input without full-page reloads and call Supabase auth methods (sign-up, sign-in, signOut) directly.

## Common frontend components in the repo

- `components/sign-up-form.tsx` (client) — form state, validation, calls `createClient().auth.signUp()`.
- `components/login-form.tsx` (client) — form state, calls `createClient().auth.signInWithPassword()`.
- `components/forgot-password-form.tsx` & `components/update-password-form.tsx` (client) — password reset flow.
- `components/logout-button.tsx` (client) — calls `signOut()` then redirects client-side.
- `components/auth-button.tsx` (server) — shows user email or sign-in links based on `supabase.auth.getClaims()`.

Example: `LogoutButton` (client)

```tsx
"use client";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export function LogoutButton() {
	const router = useRouter();
	const logout = async () => {
		const supabase = createClient();
		await supabase.auth.signOut();
		router.push("/auth/login");
	};
	return <button onClick={logout}>Logout</button>;
}
```

Example: `AuthButton` (server)

```tsx
import { createClient } from "@/lib/supabase/server";

export async function AuthButton() {
	const supabase = await createClient();
	const { data } = await supabase.auth.getClaims();
	const user = data?.claims;
	return user ? <div>Hey, {user.email}</div> : <div><a href="/auth/login">Sign in</a></div>;
}
```

## Forms and UX patterns

- Keep forms as client components so you can show loading/error state and validate before calling Supabase.
- Use `isLoading` booleans and display `error` messages returned from Supabase for good UX.
- For sign-up, include `emailRedirectTo` to control post-confirm redirect.

Example pattern (sign-up excerpt):

```tsx
const supabase = createClient();
const { error } = await supabase.auth.signUp({
	email,
	password,
	options: { emailRedirectTo: `${window.location.origin}/protected` },
});
if (error) setError(error.message);
```

## Data fetching patterns

- Server-rendered data: use server components and `lib/supabase/server.ts` to fetch data on the server and render it directly.
- Client fetching: use the browser client in client components (for dynamic UI updates) or use SWR/React Query for caching.

Example: protected user details in `app/protected/page.tsx`

```tsx
async function UserDetails() {
	const supabase = await createClient(); // server client
	const { data, error } = await supabase.auth.getClaims();
	if (error || !data?.claims) redirect('/auth/login');
	return JSON.stringify(data.claims, null, 2);
}
```

## Suspense and async server components

- The starter uses `Suspense` to show server-rendered async data (see `app/page.tsx` and `app/protected/page.tsx`). Keep long-running data fetches inside server components and wrap with `<Suspense>` in parent components for a smoother experience.

## UI primitives (`components/ui/*`)

- Prefer composing `Button`, `Card`, `Input`, `Label` for consistent styling and behavior.
- These primitives are simple wrappers — inspect them to learn how styles and props are passed.

## Error handling and debugging

- Surface Supabase error messages in the UI for initial learning, but avoid showing raw errors in production; map them to user-friendly messages.
- Use browser devtools network tab to inspect Supabase requests and cookies.

## Best practices & patterns

- Keep business logic in server components or server routes when it requires secrets or service_role keys.
- Keep forms and interactive UI in client components.
- Use `lib/supabase/client.ts` only in client components and `lib/supabase/server.ts` only in server components.
- Always create a new server client per request.

## Next

- With frontend integration documented, the next step is Step 7: session handling and protected routes (`documentation/07-session-handling-and-protected-routes.md`).
