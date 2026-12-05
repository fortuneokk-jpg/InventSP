# InventSP Operations Manager

Web app for the InventSP Supabase project: Dashboard, Devices (issue and return) and Ops Dispatch,
with the admin "view as" role switch.

## Run it
```
npm install
cp .env.example .env     # public URL + publishable key only
npm run dev
```
Sign in with an existing InventSP account (admins can add users with `admin_create_user`).
Turn **off** public sign-ups in Supabase Auth settings, and turn **on** leaked-password protection.

## Host it (GitHub + Vercel, Netlify or Cloudflare Pages)
1. Push this folder to a GitHub repo (`.env` is git-ignored).
2. Import the repo in your host. Build command `npm run build`, output folder `dist`.
3. Add the two `VITE_` variables from `.env.example` in the host's environment settings.
4. In Supabase, Auth > URL Configuration: set the Site URL to your hosted address.

## Turn on Ops Dispatch (the AI step)
The page calls an Edge Function so your Anthropic key never reaches the browser.
```
supabase login
supabase link --project-ref xstjznhcpungxhrjrvdq
supabase secrets set ANTHROPIC_API_KEY=your-key
supabase functions deploy tailor-instructions
```
The function only answers signed-in users whose effective role is admin or operator.

## Roles
- Dispatch shows for admin and operator. Managers do not see the link and the function refuses them.
- Admins get a "View as" selector. It never changes their stored role. A banner shows while previewing.

## Not built yet
Stock, Transfers, Stock counts, Marshals management and Credentials screens.
