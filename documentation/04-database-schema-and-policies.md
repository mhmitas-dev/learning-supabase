
# Database schema and policies

This document explains the typical database structure and row-level security (RLS) policies used by the starter template, how to inspect them in Supabase, and common examples you'll need for a simple auth-backed app.

> Note: This starter does not include SQL migration files in the repository. The authoritative schema lives in your Supabase project (Dashboard). Use the SQL editor in the Supabase dashboard or `supabase` CLI to export/import migrations.

## Typical tables in the starter

The starter focuses on authentication and a minimal app structure. Common tables you may add or see in examples:

- `users` (optional): If you store profile metadata separate from `auth.users`.
- `posts` / `notes` / `todos`: Example app tables that store user-created content.

Example `posts` table schema (SQL):

```sql
create table public.posts (
	id uuid primary key default gen_random_uuid(),
	user_id uuid references auth.users(id) not null,
	title text not null,
	content text,
	inserted_at timestamptz default now()
);
```

## Row-Level Security (RLS)

Supabase (Postgres) supports RLS which enforces access rules per row. For auth-backed apps you generally:

1. Enable RLS on the table.
2. Create policies for `authenticated` users and any public read access you need.

Example: Allow users to insert and select only their own posts.

```sql
-- enable RLS
alter table public.posts enable row level security;

-- allow users to insert rows where the `user_id` matches the current user's id
create policy "Users can insert their own posts" on public.posts
	for insert using (auth.role() = 'authenticated') with check (user_id = auth.uid());

-- allow users to select only their own posts
create policy "Users can select their own posts" on public.posts
	for select using (user_id = auth.uid());
```

Notes:
- `auth.uid()` is a Supabase Postgres function that returns the authenticated user's `sub`/id when a valid JWT is presented.
- `auth.role()` returns the role (for typical clients it's `authenticated` for signed-in users).

## Public read access

If you want public read access (e.g., for a blog), create a `select` policy that allows `true` for public rows or use a view that selects only published posts.

```sql
create policy "Public can select published posts" on public.posts
	for select using (published = true);
```

## Using `auth.users` vs custom `users` table

- Supabase Auth provides `auth.users` which contains core identity information. You can read this table in SQL functions but it's not directly writable from client-side code.
- For profile data (display name, avatar, metadata) it's common to create a separate `profiles` table keyed by `id` referencing `auth.users(id)` and maintain it via server functions or edge functions.

Example `profiles` table and policy:

```sql
create table public.profiles (
	id uuid primary key references auth.users(id) on delete cascade,
	username text,
	bio text,
	updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Profiles: authenticated users can manage their own profile" on public.profiles
	for all using (auth.uid() = id) with check (auth.uid() = id);
```

## Best practices

- Enable RLS on all tables that contain user data and explicitly create policies for the operations you need.
- Use Postgres functions and `auth.uid()` where possible so policies remain concise and secure.
- Keep service_role keys only on the server — do not use them in client-side code or `NEXT_PUBLIC_` env vars.
- Test policies with the Supabase SQL editor and the `auth.jwt()` helper to simulate different users.

## How to inspect and export schema

- In Supabase dashboard: go to Database → Tables to view columns and policies for each table.
- Use the SQL editor to run `select * from pg_catalog.pg_tables` or to view `pg_policy` entries.
- Use the `supabase` CLI to pull migrations locally: `supabase db diff` / `supabase db dump`.

## Example workflow to add a table and policy

1. Open Supabase Dashboard → SQL Editor.
2. Run the `create table` SQL block for your resource (e.g., `posts`).
3. Enable RLS and create `select`, `insert`, `update`, `delete` policies that use `auth.uid()` as appropriate.
4. Test from your app (or SQL editor) while logged in as a test user.

## Troubleshooting common issues

- Users cannot read/write rows: confirm RLS is enabled and policies allow the intended action. Remember `using` controls row visibility for `select`/`update`/`delete` and `with check` controls whether an insert/update is allowed.
- Unexpected 401/403: ensure client requests include cookies or a valid JWT and that the table policies accept `auth.uid()`.
- Missing redirect behavior on auth flows: make sure the redirect URLs used in emails are whitelisted in Supabase Auth settings.

## Next

- With schema and policies understood, the next step is to document API routes and server actions (`documentation/05-api-routes-and-server-actions.md`).
