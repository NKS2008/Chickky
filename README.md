# Chickky 🐥 — Family Poultry Expense Manager

A responsive Next.js app for a private family poultry farm. It uses Vercel for hosting and Supabase Auth + PostgreSQL for shared family records.

## Features
- Shared family expense database
- Family access-code-gated account creation
- Email/password sign-in
- Add, edit and delete expenses
- Date, category, description, amount, quantity/unit, batch/shed, paid-to and payment method
- Dashboard KPIs, month filter, search
- Monthly bar chart and category doughnut chart
- Mobile and desktop responsive UI

## 1. Create Supabase project
1. Create a project at https://supabase.com.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In **Project Settings → API**, copy the Project URL, anon/public key and service_role key.
4. Keep the service_role key secret. Never prefix it with `NEXT_PUBLIC_`.

## 2. Configure environment
Copy `.env.example` to `.env.local` and fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FAMILY_ACCESS_CODE` — choose a long code shared only with family members
- `FAMILY_ID` — use the UUID in the SQL seed (or change it in both SQL and env)

Also add `NEXT_PUBLIC_FAMILY_ID` with the same UUID. It is a public identifier, not a secret.

Example:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
FAMILY_ACCESS_CODE=make-this-a-long-random-secret
FAMILY_ID=11111111-1111-4111-8111-111111111111
NEXT_PUBLIC_FAMILY_ID=11111111-1111-4111-8111-111111111111
```

## 3. Run locally
Requires Node.js 20.9+.
```
npm install
npm run dev
```
Open http://localhost:3000.

## 4. Deploy to Vercel
1. Push this project to a private GitHub repository.
2. Import that repository in https://vercel.com/new.
3. Add all environment variables from `.env.local` in **Project → Settings → Environment Variables**.
4. Deploy.

## Family access model
- A new family member selects **Create family account** and enters the shared family access code.
- The server validates the code and creates the Supabase Auth user plus a family profile.
- Existing members sign in with their own email/password.
- PostgreSQL Row Level Security restricts expense and category data to users with a profile in the family.
- Keep the access code private and rotate it if it is shared outside the family.

## Important security notes
- The Supabase service role key is used only by the server-side signup route. It must never be exposed in browser code or committed to Git.
- Row Level Security is enabled for the family tables. Do not disable it.
- Anyone who knows the shared access code can create an account, so use a long random code and share it privately.
- Consider enabling Supabase Auth rate limits and periodically reviewing family accounts.
- Back up your Supabase database regularly.

## Notes
The app currently starts with an empty database. Your existing Excel expenses are not automatically imported. Import them only after verifying the rows and date/category mappings.
