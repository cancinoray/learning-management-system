# Supabase Setup Guide

This guide will walk you through setting up Supabase for the Learning Management System.

## Step 1: Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up or log in to your account
3. Click "New Project"
4. Fill in the project details:
   - **Name**: Learning Management System (or your preferred name)
   - **Database Password**: Create a strong password (save this securely)
   - **Region**: Choose the region closest to your users
   - **Pricing Plan**: Select Free tier for development
5. Click "Create new project"
6. Wait for the project to be provisioned (this may take a few minutes)

## Step 2: Get Your API Keys

1. In your Supabase project dashboard, go to **Settings** → **API**
2. You'll need the following values:
   - **Project URL**: Found under "Project URL"
   - **anon/public key**: Found under "Project API keys" → "anon public"
   - **service_role key**: Found under "Project API keys" → "service_role" (keep this secret!)

3. Copy these values - you'll need them for your `.env.local` file

**For Next.js**, you only need:
- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The service_role key is not needed for this setup.

## Step 3: Set Up the Database

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New query"
3. Copy the contents of `supabase/migrations/001_initial_schema.sql`
4. Paste it into the SQL editor
5. Click "Run" (or press Ctrl+Enter / Cmd+Enter)
6. You should see "Success. No rows returned" - this means the tables were created successfully

### Verify Tables Were Created

1. Go to **Table Editor** in the sidebar
2. You should see the following tables:
   - `user_profiles`
   - `learning_materials`
   - `exercises`
   - `exercise_questions`
   - `student_submissions`

## Step 4: Set Up Authentication

1. Go to **Authentication** → **Providers** in the sidebar
2. Ensure **Email** provider is enabled (it should be enabled by default)
3. Configure email settings if needed:
   - Go to **Authentication** → **Settings**
   - Configure email templates if desired
   - Set up email confirmation settings (optional for development)

### Enable Email Signup (if not already enabled)

1. Go to **Authentication** → **Settings**
2. Under "Auth Providers", ensure "Enable Email Signup" is toggled ON
3. For development, you can disable "Confirm email" to allow immediate signup

## Step 5: Create Storage Bucket

1. Go to **Storage** in the sidebar
2. Click "New bucket"
3. Configure the bucket:
   - **Name**: `materials` (must be exactly this name)
   - **Public bucket**: Toggle ON (so students can access files)
   - **File size limit**: Set as needed (e.g., 50MB)
   - **Allowed MIME types**: Leave empty to allow all types, or specify types like `application/pdf,image/*,video/*`
4. Click "Create bucket"

### Set Up Storage Policies (Optional but Recommended)

**Important**: If you're having errors creating policies through the UI, use the SQL method below instead.

#### Method 1: Using SQL Editor (Recommended)

1. Go to **SQL Editor** in your Supabase dashboard
2. Click "New query"
3. Copy and paste this SQL:

```sql
-- Policy 1: Allow authenticated users to read files
CREATE POLICY "Allow authenticated read"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'materials');

-- Policy 2: Allow admins to upload files
CREATE POLICY "Allow admin upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'materials' AND
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Policy 3: Allow admins to delete files
CREATE POLICY "Allow admin delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'materials' AND
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

4. Click "Run" to execute

#### Method 2: Using Storage UI

1. Go to **Storage** → **Policies**
2. Click on the `materials` bucket
3. Click "New Policy"
4. For each policy, use these settings:

**Policy 1: Allow authenticated users to read files**
- Policy name: `Allow authenticated read`
- Allowed operation: `SELECT`
- Policy definition (paste exactly):
```sql
bucket_id = 'materials' AND auth.role() = 'authenticated'
```

**Policy 2: Allow admins to upload files**
- Policy name: `Allow admin upload`
- Allowed operation: `INSERT`
- Policy definition (paste exactly):
```sql
bucket_id = 'materials' AND EXISTS (
  SELECT 1 FROM user_profiles
  WHERE id = auth.uid() AND role = 'admin'
)
```

**Policy 3: Allow admins to delete files**
- Policy name: `Allow admin delete`
- Allowed operation: `DELETE`
- Policy definition (paste exactly):
```sql
bucket_id = 'materials' AND EXISTS (
  SELECT 1 FROM user_profiles
  WHERE id = auth.uid() AND role = 'admin'
)
```

**Note**: If you get errors, make sure:
- The `materials` bucket exists
- The `user_profiles` table exists (run the migration first)
- You're using the exact syntax above

## Step 6: Configure Environment Variables

### Next.js `.env.local` File

Create or update `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

**Important Notes**:
- The `NEXT_PUBLIC_` prefix is required for Next.js to expose these variables to the browser
- Only the `anon` key is needed (not the service_role key) since we're using Supabase's built-in security
- Never commit `.env.local` to version control (it's already in `.gitignore`)
- After updating `.env.local`, restart your Next.js development server

## Step 7: Create Your First Admin User

### Option 1: Using Supabase Dashboard

1. Go to **Authentication** → **Users**
2. Click "Add user" → "Create new user"
3. Enter:
   - **Email**: your-admin-email@example.com
   - **Password**: a secure password
   - **Auto Confirm User**: Toggle ON (for development)
4. Click "Create user"
5. Copy the User UUID that appears

6. Go to **SQL Editor** and run:
```sql
INSERT INTO user_profiles (id, role, name)
VALUES ('paste-user-uuid-here', 'admin', 'Your Name');
```

### Option 2: Using SQL (Recommended for Development)

1. Go to **SQL Editor**
2. Run this query to create a test admin user:
```sql
-- First, create the auth user (you'll need to sign up through the app first)
-- Then update their profile:
UPDATE user_profiles 
SET role = 'admin', name = 'Admin User'
WHERE id = (SELECT id FROM auth.users WHERE email = 'your-email@example.com');
```

**Or** if you want to create a user directly:
```sql
-- Note: The easiest way is to:
-- 1. Sign up through the Next.js app at http://localhost:3000/login
-- 2. Then run this to make them admin:
UPDATE user_profiles 
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'your-email@example.com');
```

**Recommended Approach** (with automatic profile creation):
1. Set up the database trigger (see Step 8 below) to auto-create profiles
2. Sign up through the app - profile will be created automatically with role='student'
3. Update the role to 'admin' using the SQL above

## Step 8: Create Student Users

Students can sign up directly through the application:

1. Start your Next.js application: `npm run dev`
2. Go to `http://localhost:3000/login`
3. Students can sign up with their email (if signup is enabled)
4. After signup, you'll need to create their profile in the database:

```sql
-- After a student signs up, create their profile:
INSERT INTO user_profiles (id, role, name)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'student-email@example.com'),
  'student',
  'Student Name'
);
```

### Automate Profile Creation (Optional)

You can create a database trigger to automatically create profiles when users sign up:

1. Go to **SQL Editor**
2. Run this:
```sql
-- Function to create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_profiles (id, role, name)
  VALUES (new.id, 'student', COALESCE(new.raw_user_meta_data->>'name', 'User'));
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function on user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**Note**: With this trigger, you'll still need to manually update the role to 'admin' for admin users.

## Step 9: Verify Setup

### Test Database Connection

1. Go to **Table Editor**
2. Try viewing the `user_profiles` table
3. You should see your admin user (if created)

### Test Authentication

1. Make sure your `.env.local` file is configured with your Supabase credentials
2. Start your Next.js development server: `npm run dev`
3. Open `http://localhost:3000` in your browser
4. Try logging in with your admin credentials

### Test Storage

1. Try uploading a file through the admin panel
2. Check **Storage** → **materials** bucket to see if the file appears

## Troubleshooting

### Issue: "User profile not found"
- Make sure you've created a profile in the `user_profiles` table for your user
- Check that the user ID matches between `auth.users` and `user_profiles`

### Issue: "Permission denied" when accessing storage
- Check that the storage bucket is public OR
- Verify that storage policies are set up correctly
- Make sure you're using the correct API keys

### Issue: Can't insert into tables
- Verify that Row Level Security (RLS) policies are set up correctly
- Check that you're authenticated and have the correct role
- For admin operations, ensure your user profile has `role = 'admin'`

### Issue: Files not uploading
- Verify the storage bucket name is exactly `materials`
- Check that the bucket is public or policies allow uploads
- Verify your `NEXT_PUBLIC_SUPABASE_ANON_KEY` is correct in `.env.local`
- Make sure you're logged in as an admin user

### Issue: Error creating storage bucket policies
**Common errors and solutions:**

1. **"relation does not exist" or "table user_profiles does not exist"**
   - Solution: Run the database migration first (`supabase/migrations/001_initial_schema.sql`)
   - The `user_profiles` table must exist before creating policies that reference it

2. **"syntax error" when creating policy in UI**
   - Solution: Use the SQL Editor method instead (see Method 1 above)
   - The SQL method is more reliable and shows clearer error messages

3. **"policy already exists"**
   - Solution: Delete the existing policy first, then create a new one
   - Or use `CREATE POLICY IF NOT EXISTS` in SQL (though this may not work in all Supabase versions)

4. **"bucket does not exist"**
   - Solution: Create the `materials` bucket first (Step 5 above)
   - Make sure the bucket name is exactly `materials` (case-sensitive)

5. **"permission denied" even after creating policies**
   - Solution: Make sure you've enabled RLS on storage.objects:
     ```sql
     ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
     ```
   - Or make the bucket public (toggle "Public bucket" ON in bucket settings)

**Quick Fix**: If policies are causing issues, you can temporarily make the bucket public:
1. Go to **Storage** → **Buckets**
2. Click on `materials` bucket
3. Toggle "Public bucket" to ON
4. This allows anyone with the URL to access files (less secure, but works for development)

## Security Best Practices

1. **Never commit `.env.local` files** to version control (already in `.gitignore`)
2. **Use RLS policies** - they're already set up in the migration
3. **Only use anon key** - The `NEXT_PUBLIC_SUPABASE_ANON_KEY` is safe to use in frontend code
4. **Never expose service_role key** - Not needed for this Next.js setup
5. **Regular backups** - Supabase provides automatic backups on paid plans
6. **Monitor usage** - Check your Supabase dashboard for API usage and storage

## Additional Configuration

### Email Templates (Optional)

1. Go to **Authentication** → **Email Templates**
2. Customize the email templates for:
   - Confirm signup
   - Reset password
   - Magic link

### Database Backups

1. Go to **Settings** → **Database**
2. Configure backup settings (available on paid plans)
3. Or use pg_dump for manual backups

### API Rate Limiting

1. Go to **Settings** → **API**
2. Configure rate limits if needed
3. Monitor usage in the dashboard

## Quick Setup Checklist

After completing this setup:

1. ✅ Created Supabase project
2. ✅ Got API keys (URL and anon key)
3. ✅ Ran database migration (`supabase/migrations/001_initial_schema.sql`)
4. ✅ Created storage bucket named "materials"
5. ✅ Created `.env.local` file with credentials
6. ✅ Started Next.js server: `npm run dev`
7. ✅ Created first admin user
8. ✅ Tested admin login at `http://localhost:3000`
9. ✅ Uploaded a test material
10. ✅ Created a test exercise
11. ✅ Tested student signup and login
12. ✅ Verified students can access materials and take exercises

## Troubleshooting Environment Variables

If you see errors about missing Supabase credentials:

1. **Check `.env.local` exists** in the project root (not in a subdirectory)
2. **Verify variable names** are exactly:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. **No quotes** around values in `.env.local`
4. **Restart the server** after changing `.env.local`:
   ```bash
   # Stop server (Ctrl+C)
   npm run dev
   ```
5. **Check values** - Make sure they don't contain `your_supabase_url_here` or similar placeholders

See `SETUP_QUICKSTART.md` for more detailed troubleshooting.

Your Supabase setup is now complete! 🎉

