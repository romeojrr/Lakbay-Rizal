# Connect Lakbay Rizal to Supabase

1. Open your Supabase project. In **SQL Editor**, create a query, paste all of [lakbay-progress.sql](./lakbay-progress.sql), and click **Run**. It creates one save per account and gives each signed-in user access to their own row. Supabase Auth manages email addresses and passwords.
2. In your project’s **Connect** dialog, copy the project URL and the **Publishable key**. You can also find the key under **Settings → API Keys**.
3. In the Lakbay Rizal project root, copy `.env.example` to `.env.local` and enter the values.

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
   ```

   Use the browser publishable key. Database passwords, secret keys, and `service_role` keys belong on trusted servers. For a hosted app, set the same variables in the hosting provider’s build environment.

4. In **Authentication → Providers → Email**, enable email and password sign-ups. Keep email confirmation enabled. In **Authentication → URL Configuration**, set **Site URL** to your deployed app’s base URL. Add `http://localhost:5173/?lakbay-confirm=1` for local testing and `https://YOUR-APP-HOST/?lakbay-confirm=1` for your deployment under **Redirect URLs**. Include the app’s base path if it’s hosted in a subdirectory.
   To send confirmation emails to people outside your Supabase project team, configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) in Authentication.
5. Restart `npm run dev`, or rebuild and redeploy the hosted app. Open **Sign in** from the landing page or **Settings → Account and cloud save**. The sign-in and sign-up pages are at `/login` and `/signup`.

Guests can start playing from the home page after confirming that their progress is saved in that browser and does not sync to other devices. Guest save codes remain available in Settings. Choose the guest-copy checkbox while signing in or registering to carry over your current browser progress into an empty account. An existing account save takes precedence. Signing out restores the browser’s guest save.

Account saves sync automatically. If the connection drops while playing, the browser keeps unsynced account changes for a retry. If another device changed the same save, Settings lets you download a backup of this device’s progress before loading the account save.

- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase email and password authentication](https://supabase.com/docs/guides/auth/passwords)
- [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
