# Quick Start Guide

## ⚠️ Environment Variables Required

The error you're seeing means your Supabase credentials are not configured. Follow these steps:

### Step 1: Get Your Supabase Credentials

1. Go to your Supabase project dashboard: https://supabase.com/dashboard
2. Select your project (or create a new one)
3. Go to **Settings** → **API**
4. Copy these two values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (a long string starting with `eyJ...`)

### Step 2: Configure Environment Variables

1. Open `.env.local` in the project root
2. Replace the placeholder values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-actual-anon-key-here
```

**Important**: 
- Remove `your_supabase_url_here` and `your_supabase_anon_key_here`
- Use your actual values from Supabase dashboard
- Don't include quotes around the values

### Step 3: Restart the Development Server

After updating `.env.local`:

1. Stop the server (Ctrl+C)
2. Restart it:
```bash
npm run dev
```

### Step 4: Set Up Database (First Time Only)

If you haven't set up the database yet:

1. Go to Supabase Dashboard → SQL Editor
2. Copy the contents of `supabase/migrations/001_initial_schema.sql`
3. Paste and run it in the SQL Editor
4. Create a storage bucket named "materials" (see `SUPABASE_SETUP.md` for details)

## Still Having Issues?

- Check that `.env.local` exists in the project root
- Verify the file doesn't have quotes around values
- Make sure you restarted the dev server after changing `.env.local`
- See `SUPABASE_SETUP.md` for detailed setup instructions

